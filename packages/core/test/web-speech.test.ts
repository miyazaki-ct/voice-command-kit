import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebSpeechProvider } from '../src/web-speech';
import type { SpeechProviderEvent } from '../src/types';

class FakeSpeechRecognition {
  static instances: FakeSpeechRecognition[] = [];
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onstart: ((event: Event) => void) | null = null;
  onsoundstart: ((event: Event) => void) | null = null;
  onresult: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onend: ((event: Event) => void) | null = null;

  constructor() {
    FakeSpeechRecognition.instances.push(this);
  }

  start(): void {
    this.onstart?.(new Event('start'));
  }

  stop(): void {
    this.onend?.(new Event('end'));
  }

  abort(): void {}
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeSpeechRecognition.instances = [];
});

describe('WebSpeechProvider', () => {
  it('maps browser options and result events', () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const provider = new WebSpeechProvider();
    const events: SpeechProviderEvent[] = [];
    provider.subscribe(event => events.push(event));
    provider.start({
      language: 'zh-CN',
      continuous: true,
      interimResults: false,
      maxAlternatives: 3,
    });

    const recognition = FakeSpeechRecognition.instances[0];
    expect(recognition?.lang).toBe('zh-CN');
    expect(recognition?.continuous).toBe(true);
    expect(recognition?.interimResults).toBe(false);
    expect(recognition?.maxAlternatives).toBe(3);

    recognition?.onresult?.({
      resultIndex: 0,
      results: [
        {
          isFinal: true,
          length: 2,
          0: { transcript: 'hello', confidence: 0.9 },
          1: { transcript: 'hallo', confidence: 0.4 },
        },
      ],
    } as unknown as Event);

    expect(events).toContainEqual({
      type: 'result',
      alternatives: [
        { transcript: 'hello', confidence: 0.9 },
        { transcript: 'hallo', confidence: 0.4 },
      ],
      isFinal: true,
    });
  });

  it('emits end when stopping without an active recognition session', () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const provider = new WebSpeechProvider();
    const events: SpeechProviderEvent[] = [];
    provider.subscribe(event => events.push(event));
    provider.stop();
    expect(events).toEqual([{ type: 'end' }]);
  });

  it('maps permission errors as non-retryable', () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const provider = new WebSpeechProvider();
    const events: SpeechProviderEvent[] = [];
    provider.subscribe(event => events.push(event));
    provider.start({
      language: 'en-US',
      continuous: true,
      interimResults: true,
      maxAlternatives: 5,
    });
    FakeSpeechRecognition.instances[0]?.onerror?.({
      error: 'not-allowed',
      message: 'Permission denied',
    } as unknown as Event);
    expect(events).toContainEqual({
      type: 'error',
      error: { code: 'not-allowed', message: 'Permission denied', retryable: false },
    });
  });
});
