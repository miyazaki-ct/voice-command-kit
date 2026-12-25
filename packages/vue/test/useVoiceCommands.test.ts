import { describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from '@vue/server-renderer';
import type { SpeechProvider, SpeechProviderEvent } from '@austinmywork/voice-command-kit';
import { useVoiceCommands, type VoiceCommandsApi } from '../src/useVoiceCommands';

class MockProvider implements SpeechProvider {
  readonly id = 'mock';
  readonly privacy = 'local' as const;
  private readonly listeners = new Set<(event: SpeechProviderEvent) => void>();

  isSupported(): boolean {
    return true;
  }

  start(): void {
    this.emit({ type: 'start' });
  }

  stop(): void {
    this.emit({ type: 'end' });
  }

  abort(): void {}

  subscribe(listener: (event: SpeechProviderEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: SpeechProviderEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}

describe('useVoiceCommands', () => {
  it('exposes reactive state and manual command triggering', async () => {
    const provider = new MockProvider();
    const handler = vi.fn();
    let api: VoiceCommandsApi | undefined;

    const app = createSSRApp({
      setup() {
        api = useVoiceCommands({
          provider,
          commands: [{ phrase: 'hello', handler }],
        });
        return () => null;
      },
    });

    await renderToString(app);

    expect(api?.state.value).toBe('idle');
    expect(api?.trigger('hello')?.command.phrase).toBe('hello');
    expect(handler).toHaveBeenCalledOnce();

    api?.start();
    expect(api?.state.value).toBe('listening');

    provider.emit({
      type: 'error',
      error: { code: 'network', message: 'offline', retryable: false },
    });
    expect(api?.error.value?.code).toBe('network');
  });
});
