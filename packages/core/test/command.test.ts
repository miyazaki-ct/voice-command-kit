import { describe, expect, it, vi } from 'vitest';
import { CommandRegistry } from '../src/command';
import type { VoiceCommand } from '../src/types';

const command = (overrides: Partial<VoiceCommand> = {}): VoiceCommand => ({
  phrase: 'hello',
  handler: vi.fn(),
  ...overrides,
});

describe('CommandRegistry', () => {
  it('matches exact phrases case-insensitively', () => {
    const registry = new CommandRegistry();
    registry.set([command()]);
    expect(registry.match('  HELLO  ', 1)?.command.phrase).toBe('hello');
    expect(registry.match('hello there', 1)).toBeNull();
  });

  it('supports aliases', () => {
    const registry = new CommandRegistry();
    registry.set([command({ phrase: 'open dashboard', aliases: ['show dashboard'] })]);
    expect(registry.match('show dashboard', 1)?.phrase).toBe('show dashboard');
  });

  it('captures named and splat parameters', () => {
    const registry = new CommandRegistry();
    registry.set([
      command({
        phrase: 'search for *query',
        params: { query: { type: 'string' } },
      }),
    ]);
    expect(registry.match('search for dark mode', 1)?.params).toEqual({ query: 'dark mode' });
  });

  it('supports optional words', () => {
    const registry = new CommandRegistry();
    registry.set([command({ phrase: 'say hello (to my little) friend' })]);
    expect(registry.match('say hello friend', 1)).not.toBeNull();
    expect(registry.match('say hello to my little friend', 1)).not.toBeNull();
  });

  it('coerces number parameters and rejects invalid values', () => {
    const registry = new CommandRegistry();
    registry.set([
      command({
        phrase: 'set volume :level',
        params: { level: { type: 'number' } },
      }),
    ]);
    expect(registry.match('set volume 42', 1)?.params).toEqual({ level: 42 });
    expect(registry.match('set volume loud', 1)).toBeNull();
  });

  it('coerces enum parameters to their canonical value', () => {
    const registry = new CommandRegistry();
    registry.set([
      command({
        phrase: 'set theme :theme',
        params: { theme: { type: 'enum', values: ['dark', 'light'] } },
      }),
    ]);
    expect(registry.match('set theme DARK', 1)?.params).toEqual({ theme: 'dark' });
    expect(registry.match('set theme blue', 1)).toBeNull();
  });

  it('honors minimum confidence', () => {
    const registry = new CommandRegistry();
    registry.set([command({ minConfidence: 0.8 })]);
    expect(registry.match('hello', 0.79)).toBeNull();
    expect(registry.match('hello', 0.8)).not.toBeNull();
  });

  it('removes commands by phrase', () => {
    const registry = new CommandRegistry();
    registry.set([command(), command({ phrase: 'goodbye' })]);
    registry.remove('HELLO');
    expect(registry.match('hello', 1)).toBeNull();
    expect(registry.match('goodbye', 1)).not.toBeNull();
  });
});
