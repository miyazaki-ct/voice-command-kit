import { CommandRegistry, type CommandMatch } from './command';
import type {
  KitState,
  ProviderStartOptions,
  RecognitionAlternative,
  SpeechProvider,
  SpeechProviderError,
  SpeechProviderEvent,
  VoiceCommand,
  VoiceCommandKitOptions,
  VoiceKitEvent,
} from './types';

export type StartOptions = { paused?: boolean };

const DEFAULT_RESTART_DELAY_MS = 250;
const DEFAULT_MAX_RESTART_DELAY_MS = 5_000;

const retryableError = (code: string): boolean =>
  code === 'network' || code === 'no-speech' || code === 'aborted';

export class VoiceCommandKit {
  readonly provider: SpeechProvider;

  private readonly registry = new CommandRegistry();
  private readonly listeners = new Set<(event: VoiceKitEvent) => void>();
  private readonly unsubscribeProvider: () => void;
  private readonly autoRestart: boolean;
  private readonly restartDelayMs: number;
  private readonly maxRestartDelayMs: number;
  private readonly onStateChange?: (state: KitState) => void;
  private readonly onError?: (error: SpeechProviderError) => void;

  private state: KitState = 'idle';
  private language: string;
  private continuous: boolean;
  private interimResults: boolean;
  private maxAlternatives: number;
  private desiredListening = false;
  private paused = false;
  private restartTimer: ReturnType<typeof setTimeout> | undefined;
  private restartAttempt = 0;

  constructor(options: VoiceCommandKitOptions) {
    if (!options.provider) throw new Error('VoiceCommandKit requires a speech provider.');

    this.provider = options.provider;
    this.language = options.language ?? 'en-US';
    this.continuous = options.continuous ?? true;
    this.interimResults = options.interimResults ?? true;
    this.maxAlternatives = options.maxAlternatives ?? 5;
    this.autoRestart = options.autoRestart ?? true;
    this.restartDelayMs = options.restartDelayMs ?? DEFAULT_RESTART_DELAY_MS;
    this.maxRestartDelayMs = options.maxRestartDelayMs ?? DEFAULT_MAX_RESTART_DELAY_MS;
    this.onStateChange = options.onStateChange;
    this.onError = options.onError;
    this.registry.set(options.commands ?? []);
    this.unsubscribeProvider = this.provider.subscribe(event => this.handleProviderEvent(event));

    if (!this.provider.isSupported()) this.setState('unsupported');
  }

  getState(): KitState {
    return this.state;
  }

  isSupported(): boolean {
    return this.provider.isSupported();
  }

  get privacy(): SpeechProvider['privacy'] {
    return this.provider.privacy;
  }

  getLanguage(): string {
    return this.language;
  }

  setCommands(commands: readonly VoiceCommand[], reset = true): void {
    if (reset) this.registry.set(commands);
    else this.registry.add(commands);
  }

  addCommands(commands: readonly VoiceCommand[]): void {
    this.registry.add(commands);
  }

  removeCommands(phrase?: string): void {
    this.registry.remove(phrase);
  }

  setLanguage(language: string): void {
    this.language = language;
    if (this.desiredListening && !this.paused) this.restart();
  }

  start(options: StartOptions = {}): void {
    if (!this.provider.isSupported()) {
      this.setState('unsupported');
      return;
    }

    this.clearRestart();
    this.desiredListening = true;
    this.paused = options.paused ?? false;
    this.restartAttempt = 0;
    this.setState('starting');
    this.startProvider();
  }

  stop(): void {
    this.desiredListening = false;
    this.paused = false;
    this.clearRestart();
    this.setState('stopping');
    this.provider.stop();
  }

  abort(): void {
    this.desiredListening = false;
    this.paused = false;
    this.clearRestart();
    this.provider.abort();
    this.setState('idle');
  }

  pause(): void {
    if (this.state !== 'listening') return;
    this.paused = true;
    this.setState('paused');
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.paused = false;
    this.setState('listening');
  }

  trigger(transcript: string): CommandMatch | null {
    return this.processTranscript(transcript, 1, true);
  }

  subscribe(listener: (event: VoiceKitEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  destroy(): void {
    this.abort();
    this.unsubscribeProvider();
    this.listeners.clear();
  }

  private getStartOptions(): ProviderStartOptions {
    return {
      language: this.language,
      continuous: this.continuous,
      interimResults: this.interimResults,
      maxAlternatives: this.maxAlternatives,
    };
  }

  private startProvider(): void {
    try {
      this.provider.start(this.getStartOptions());
    } catch (error) {
      this.handleError({
        code: 'start-failed',
        message: error instanceof Error ? error.message : String(error),
        retryable: false,
      });
    }
  }

  private restart(): void {
    this.clearRestart();
    this.provider.abort();
    this.setState('starting');
    this.startProvider();
  }

  private handleProviderEvent(event: SpeechProviderEvent): void {
    switch (event.type) {
      case 'start':
        this.setState(this.paused ? 'paused' : 'listening');
        break;
      case 'result':
        this.emit({ ...event });
        if (!event.isFinal || this.paused) break;
        this.processAlternatives(event.alternatives);
        this.restartAttempt = 0;
        break;
      case 'end':
        if (this.desiredListening && !this.paused) this.scheduleRestart();
        else if (!this.desiredListening) this.setState('idle');
        break;
      case 'error': {
        const error = {
          ...event.error,
          retryable: event.error.retryable || retryableError(event.error.code),
        };
        this.handleError(error);
        break;
      }
    }
  }

  private processAlternatives(alternatives: RecognitionAlternative[]): void {
    for (const alternative of alternatives) {
      const match = this.processTranscript(alternative.transcript, alternative.confidence, false);
      if (match) return;
    }
    this.emit({ type: 'nomatch', alternatives, isFinal: true });
  }

  private processTranscript(
    transcript: string,
    confidence: number,
    manual: boolean,
  ): CommandMatch | null {
    const match = this.registry.match(transcript, confidence);
    if (!match) {
      if (manual) {
        this.emit({
          type: 'nomatch',
          alternatives: [{ transcript, confidence }],
          isFinal: true,
        });
      }
      return null;
    }

    this.emit({
      type: 'match',
      command: match.command,
      phrase: match.phrase,
      params: match.params,
      transcript,
      confidence,
    });

    match.command.handler(match.params, {
      kit: this,
      provider: this.provider,
      language: this.language,
      transcript,
      confidence,
    });

    return match;
  }

  private handleError(error: SpeechProviderError): void {
    this.emit({ type: 'error', error });
    this.onError?.(error);

    if (!this.desiredListening || !error.retryable) {
      this.setState('error');
      return;
    }
    this.scheduleRestart();
  }

  private scheduleRestart(): void {
    if (!this.autoRestart || !this.desiredListening || this.paused) return;

    this.clearRestart();
    const delay = Math.min(
      this.restartDelayMs * 2 ** this.restartAttempt,
      this.maxRestartDelayMs,
    );
    this.restartAttempt += 1;
    this.restartTimer = setTimeout(() => {
      this.restartTimer = undefined;
      this.setState('starting');
      this.startProvider();
    }, delay);
  }

  private clearRestart(): void {
    if (this.restartTimer !== undefined) {
      clearTimeout(this.restartTimer);
      this.restartTimer = undefined;
    }
  }

  private setState(state: KitState): void {
    if (this.state === state) return;
    this.state = state;
    this.onStateChange?.(state);
    this.emit({ type: 'statechange', state });
  }

  private emit(event: VoiceKitEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
