import { afterEach, describe, expect, it, vi } from 'vitest';
import { VoiceCommandKit } from '../src/engine';
import { MockSpeechProvider } from './helpers';

afterEach(() => vi.useRealTimers());

describe('VoiceCommandKit', () => {
  it('starts, matches final results, and stops', () => {
    const provider = new MockSpeechProvider();
    const handler = vi.fn();
    const kit = new VoiceCommandKit({
      provider,
      commands: [{ phrase: 'hello', handler }],
    });

    kit.start();
    expect(kit.getState()).toBe('listening');
    provider.emit({
      type: 'result',
      alternatives: [{ transcript: 'hello', confidence: 0.9 }],
      isFinal: true,
    });
    expect(handler).toHaveBeenCalledOnce();
    kit.stop();
    expect(kit.getState()).toBe('idle');
    expect(provider.stopCalls).toBe(1);
  });

  it('does not execute interim results', () => {
    const provider = new MockSpeechProvider();
    const handler = vi.fn();
    const kit = new VoiceCommandKit({
      provider,
      commands: [{ phrase: 'hello', handler }],
    });
    kit.start();
    provider.emit({
      type: 'result',
      alternatives: [{ transcript: 'hello', confidence: 0.9 }],
      isFinal: false,
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it('pauses command execution without stopping the provider', () => {
    const provider = new MockSpeechProvider();
    const handler = vi.fn();
    const kit = new VoiceCommandKit({
      provider,
      commands: [{ phrase: 'hello', handler }],
    });
    kit.start();
    kit.pause();
    provider.emit({
      type: 'result',
      alternatives: [{ transcript: 'hello', confidence: 0.9 }],
      isFinal: true,
    });
    expect(kit.getState()).toBe('paused');
    expect(handler).not.toHaveBeenCalled();
    expect(provider.abortCalls).toBe(0);
  });

  it('supports manual triggering when speech is unsupported', () => {
    const provider = new MockSpeechProvider();
    provider.supported = false;
    const handler = vi.fn();
    const kit = new VoiceCommandKit({
      provider,
      commands: [{ phrase: 'hello', handler }],
    });
    expect(kit.getState()).toBe('unsupported');
    expect(kit.trigger('hello')?.command.phrase).toBe('hello');
    expect(handler).toHaveBeenCalledOnce();
  });

  it('restarts after retryable errors with backoff', () => {
    vi.useFakeTimers();
    const provider = new MockSpeechProvider();
    const kit = new VoiceCommandKit({
      provider,
      restartDelayMs: 10,
      maxRestartDelayMs: 20,
    });
    kit.start();
    provider.emit({
      type: 'error',
      error: { code: 'network', message: 'offline', retryable: true },
    });
    expect(provider.startCalls).toBe(1);
    vi.advanceTimersByTime(10);
    expect(provider.startCalls).toBe(2);
    provider.emit({
      type: 'error',
      error: { code: 'network', message: 'offline', retryable: true },
    });
    vi.advanceTimersByTime(19);
    expect(provider.startCalls).toBe(2);
    vi.advanceTimersByTime(1);
    expect(provider.startCalls).toBe(3);
    kit.destroy();
  });

  it('does not restart after permission errors', () => {
    vi.useFakeTimers();
    const provider = new MockSpeechProvider();
    const kit = new VoiceCommandKit({ provider });
    kit.start();
    provider.emit({
      type: 'error',
      error: { code: 'not-allowed', message: 'Permission denied', retryable: false },
    });
    vi.runAllTimers();
    expect(kit.getState()).toBe('error');
    expect(provider.startCalls).toBe(1);
  });
});
