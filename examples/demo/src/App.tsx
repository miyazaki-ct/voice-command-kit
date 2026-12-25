import { useCallback, useEffect, useMemo, useState } from 'react';
import { WebSpeechProvider } from '@austinmywork/voice-command-kit/web-speech';
import type { VoiceCommand, VoiceKitEvent } from '@austinmywork/voice-command-kit';
import { useVoiceCommands } from '@austinmywork/voice-command-kit-react';
import { VoiceCommandButton } from '@austinmywork/voice-command-kit-ui';

const SECTIONS = ['dashboard', 'projects', 'settings'] as const;
type Section = (typeof SECTIONS)[number];
type LogEntry = { id: number; time: string; message: string };

const formatEvent = (event: VoiceKitEvent): string => {
  switch (event.type) {
    case 'statechange':
      return `state → ${event.state}`;
    case 'result':
      return `heard → ${event.alternatives.map(item => item.transcript).join(' | ')}`;
    case 'match':
      return `matched → ${event.phrase} ${JSON.stringify(event.params)}`;
    case 'nomatch':
      return 'no command matched';
    case 'error':
      return `error → ${event.error.code}: ${event.error.message}`;
    default:
      return 'unknown event';
  }
};

export default function App() {
  const provider = useMemo(() => new WebSpeechProvider(), []);
  const [section, setSection] = useState<Section>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [query, setQuery] = useState('');
  const [manualCommand, setManualCommand] = useState('open dashboard');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState('');

  const notify = useCallback((message: string) => setToast(message), []);

  const commands = useMemo(() => {
    const list: VoiceCommand[] = [
      {
        phrase: 'open dashboard',
        aliases: ['show dashboard', 'go home'],
        handler: () => setSection('dashboard'),
      },
      {
        phrase: 'show projects',
        aliases: ['open projects'],
        handler: () => setSection('projects'),
      },
      {
        phrase: 'open settings',
        aliases: ['show settings'],
        handler: () => setSection('settings'),
      },
      {
        phrase: 'set theme :theme',
        aliases: ['switch to :theme mode'],
        params: { theme: { type: 'enum', values: ['dark', 'light'] } },
        handler: ({ theme: nextTheme }) => {
          setTheme(nextTheme as 'dark' | 'light');
          notify(`Theme changed to ${nextTheme}`);
        },
      },
      {
        phrase: 'search for *query',
        aliases: ['find *query'],
        params: { query: { type: 'string' } },
        handler: ({ query: nextQuery }) => {
          setQuery(String(nextQuery));
          notify(`Searching for ${nextQuery}`);
        },
      },
      {
        phrase: 'say hello',
        handler: () => notify('Hello from voice commands!'),
      },
    ];
    return list;
  }, [notify]);

  const voice = useVoiceCommands({
    provider,
    commands,
    language: 'en-US',
    continuous: true,
    interimResults: true,
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let nextId = 0;
    return voice.kit.subscribe(event => {
      const entry: LogEntry = {
        id: ++nextId,
        time: new Date().toLocaleTimeString(),
        message: formatEvent(event),
      };
      setLogs(current => [entry, ...current].slice(0, 8));
    });
  }, [voice.kit]);

  const runManualCommand = () => voice.trigger(manualCommand);

  return (
    <main className="shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Voice Command Kit</p>
          <h1>Control this demo with your voice.</h1>
          <p className="lede">
            Typed commands, aliases, confidence thresholds, and a manual fallback --
            built on a provider-friendly core.
          </p>
        </div>
        <div className="mic-card">
          <VoiceCommandButton kit={voice.kit} />
          <p className="hint">
            {voice.supported
              ? 'Click the microphone, allow access, then try a command.'
              : 'Speech recognition is unavailable here. Use the command playground below.'}
          </p>
        </div>
      </header>

      {toast && <div className="toast" role="status">{toast}</div>}

      <section className="grid" aria-label="Demo sections">
        <nav className="card nav-card" aria-label="Voice-controlled navigation">
          <p className="card-label">Navigation</p>
          <div className="nav-list">
            {SECTIONS.map(item => (
              <button
                key={item}
                className={section === item ? 'nav-item active' : 'nav-item'}
                onClick={() => setSection(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </nav>

        <article className="card content-card">
          <p className="card-label">Active section</p>
          <h2 data-testid="active-section">{section}</h2>
          <p>Try saying “open projects”, “set theme dark”, or “search for voice interfaces”.</p>
          <label className="field-label" htmlFor="search">Search query</label>
          <input
            id="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Voice command result appears here"
          />
        </article>

        <article className="card command-card">
          <p className="card-label">Command playground</p>
          <h2>No microphone? No problem.</h2>
          <p>Run the same command registry manually.</p>
          <div className="playground">
            <input
              aria-label="Manual command"
              value={manualCommand}
              onChange={event => setManualCommand(event.target.value)}
            />
            <button className="primary" onClick={runManualCommand}>Run</button>
          </div>
          <div className="samples">
            {['open projects', 'set theme dark', 'search for typed commands', 'say hello'].map(
              sample => (
                <button key={sample} onClick={() => voice.trigger(sample)}>{sample}</button>
              ),
            )}
          </div>
        </article>
      </section>

      <section className="card log-card">
        <div className="log-heading">
          <div>
            <p className="card-label">Live events</p>
            <h2>Engine activity</h2>
          </div>
          <span className="privacy">processing: {voice.privacy}</span>
        </div>
        <ol className="log-list" data-testid="event-log">
          {logs.length === 0 && <li className="empty">Waiting for events…</li>}
          {logs.map(entry => (
            <li key={entry.id}>
              <time>{entry.time}</time>
              <span>{entry.message}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
