# Speech providers

The engine speaks only to the `SpeechProvider` interface.

```ts
interface SpeechProvider {
  readonly id: string;
  readonly privacy: 'local' | 'cloud' | 'unknown';
  isSupported(): boolean;
  start(options: ProviderStartOptions): void;
  stop(): void;
  abort(): void;
  subscribe(listener: (event: SpeechProviderEvent) => void): () => void;
}
```

## Events

```ts
type SpeechProviderEvent =
  | { type: 'start' }
  | { type: 'soundstart' }
  | {
      type: 'result';
      alternatives: Array<{ transcript: string; confidence: number }>;
      isFinal: boolean;
    }
  | { type: 'end' }
  | { type: 'error'; error: SpeechProviderError };
```

## Custom local provider skeleton

```ts
import type { SpeechProvider, SpeechProviderEvent } from '@austinmywork/voice-command-kit';

export class LocalProvider implements SpeechProvider {
  readonly id = 'local-example';
  readonly privacy = 'local' as const;
  private readonly listeners = new Set<(event: SpeechProviderEvent) => void>();

  isSupported(): boolean {
    return true;
  }

  start(): void {
    // Start the local engine and emit a start event.
  }

  stop(): void {
    // Stop the local engine and emit an end event.
  }

  abort(): void {
    // Abort without returning a final result.
  }

  subscribe(listener: (event: SpeechProviderEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
```

Only report `privacy: 'local'` when audio never leaves the user's device.
