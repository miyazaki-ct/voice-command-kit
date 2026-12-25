import type { SpeechProvider, SpeechProviderEvent } from '../src/types';

export class MockSpeechProvider implements SpeechProvider {
  readonly id = 'mock';
  readonly privacy = 'local' as const;
  supported = true;
  startCalls = 0;
  stopCalls = 0;
  abortCalls = 0;
  private readonly listeners = new Set<(event: SpeechProviderEvent) => void>();

  isSupported(): boolean {
    return this.supported;
  }

  start(): void {
    this.startCalls += 1;
    this.emit({ type: 'start' });
  }

  stop(): void {
    this.stopCalls += 1;
    this.emit({ type: 'end' });
  }

  abort(): void {
    this.abortCalls += 1;
  }

  subscribe(listener: (event: SpeechProviderEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: SpeechProviderEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
