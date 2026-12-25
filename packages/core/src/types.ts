import type { VoiceCommandKit } from './engine';

export type KitState =
  | 'idle'
  | 'starting'
  | 'listening'
  | 'paused'
  | 'stopping'
  | 'error'
  | 'unsupported';

export type ProviderPrivacy = 'local' | 'cloud' | 'unknown';
export type ParamType = 'string' | 'number' | 'enum';

export interface ParamSchema {
  type: ParamType;
  values?: readonly string[];
}

export type CommandParams = Record<string, string | number>;

export interface CommandContext {
  kit: VoiceCommandKit;
  provider: SpeechProvider;
  language: string;
  transcript: string;
  confidence: number;
}

export type CommandHandler = (params: CommandParams, context: CommandContext) => void;

export interface VoiceCommand {
  phrase: string;
  aliases?: readonly string[];
  params?: Readonly<Record<string, ParamSchema>>;
  minConfidence?: number;
  handler: CommandHandler;
}

export interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}

export interface SpeechProviderError {
  code: string;
  message: string;
  retryable: boolean;
}

export type SpeechProviderEvent =
  | { type: 'start' }
  | { type: 'soundstart' }
  | { type: 'result'; alternatives: RecognitionAlternative[]; isFinal: boolean }
  | { type: 'end' }
  | { type: 'error'; error: SpeechProviderError };

export interface ProviderStartOptions {
  language: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
}

export interface SpeechProvider {
  readonly id: string;
  readonly privacy: ProviderPrivacy;
  isSupported(): boolean;
  start(options: ProviderStartOptions): void;
  stop(): void;
  abort(): void;
  subscribe(listener: (event: SpeechProviderEvent) => void): () => void;
}

export type VoiceKitEvent =
  | { type: 'statechange'; state: KitState }
  | { type: 'result'; alternatives: RecognitionAlternative[]; isFinal: boolean }
  | {
      type: 'match';
      command: VoiceCommand;
      phrase: string;
      params: CommandParams;
      transcript: string;
      confidence: number;
    }
  | { type: 'nomatch'; alternatives: RecognitionAlternative[]; isFinal: boolean }
  | { type: 'error'; error: SpeechProviderError };

export interface VoiceCommandKitOptions {
  provider: SpeechProvider;
  commands?: readonly VoiceCommand[];
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
  autoRestart?: boolean;
  restartDelayMs?: number;
  maxRestartDelayMs?: number;
  onStateChange?: (state: KitState) => void;
  onError?: (error: SpeechProviderError) => void;
}
