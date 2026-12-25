import type {
  ProviderStartOptions,
  RecognitionAlternative,
  SpeechProvider,
  SpeechProviderError,
  SpeechProviderEvent,
} from './types';

interface BrowserSpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    readonly [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message?: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((event: Event) => void) | null;
  onsoundstart: ((event: Event) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: ((event: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

const getConstructor = (): BrowserSpeechRecognitionConstructor | undefined => {
  const scope = globalThis as typeof globalThis & {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

const toProviderError = (event: BrowserSpeechRecognitionErrorEvent): SpeechProviderError => {
  const retryableCodes = new Set(['network', 'no-speech', 'aborted']);
  return {
    code: event.error,
    message: event.message || event.error,
    retryable: retryableCodes.has(event.error),
  };
};

const readAlternatives = (result: BrowserSpeechRecognitionResult): RecognitionAlternative[] =>
  Array.from({ length: result.length }, (_, index) => {
    const alternative = result[index];
    return {
      transcript: alternative?.transcript ?? '',
      confidence: alternative?.confidence ?? 0,
    };
  }).filter(alternative => alternative.transcript.length > 0);

export class WebSpeechProvider implements SpeechProvider {
  readonly id = 'web-speech';
  readonly privacy = 'unknown' as const;

  private recognition: BrowserSpeechRecognition | undefined;
  private session = 0;
  private readonly listeners = new Set<(event: SpeechProviderEvent) => void>();

  isSupported(): boolean {
    return getConstructor() !== undefined;
  }

  start(options: ProviderStartOptions): void {
    const Constructor = getConstructor();
    if (!Constructor) {
      this.emit({
        type: 'error',
        error: {
          code: 'not-supported',
          message: 'SpeechRecognition is not available in this browser.',
          retryable: false,
        },
      });
      return;
    }

    this.abort();
    const session = ++this.session;
    const recognition = new Constructor();
    this.recognition = recognition;
    recognition.lang = options.language;
    recognition.continuous = options.continuous;
    recognition.interimResults = options.interimResults;
    recognition.maxAlternatives = options.maxAlternatives;

    recognition.onstart = () => {
      if (session === this.session) this.emit({ type: 'start' });
    };
    recognition.onsoundstart = () => {
      if (session === this.session) this.emit({ type: 'soundstart' });
    };
    recognition.onresult = event => {
      if (session !== this.session) return;
      const result = event.results[event.resultIndex];
      if (!result) return;
      this.emit({
        type: 'result',
        alternatives: readAlternatives(result),
        isFinal: result.isFinal,
      });
    };
    recognition.onerror = event => {
      if (session === this.session) {
        this.emit({ type: 'error', error: toProviderError(event) });
      }
    };
    recognition.onend = () => {
      if (session !== this.session) return;
      if (this.recognition === recognition) this.recognition = undefined;
      this.emit({ type: 'end' });
    };

    recognition.start();
  }

  stop(): void {
    if (!this.recognition) {
      this.emit({ type: 'end' });
      return;
    }
    this.recognition.stop();
  }

  abort(): void {
    this.session += 1;
    const recognition = this.recognition;
    this.recognition = undefined;
    recognition?.abort();
  }

  subscribe(listener: (event: SpeechProviderEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: SpeechProviderEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
