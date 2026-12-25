import { forwardRef, useEffect, useState } from 'react';
import type { ButtonHTMLAttributes, MouseEvent } from 'react';
import type { KitState, SpeechProviderError, VoiceCommandKit } from '@austinmywork/voice-command-kit';

const DEFAULT_LABELS: Record<KitState, string> = {
  idle: 'Start voice control',
  starting: 'Starting…',
  listening: 'Stop listening',
  paused: 'Resume voice control',
  stopping: 'Stopping…',
  error: 'Try voice control again',
  unsupported: 'Voice control unavailable',
};

export interface VoiceCommandButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  kit: VoiceCommandKit;
  labels?: Partial<Record<KitState, string>>;
  showPrivacy?: boolean;
}

export const VoiceCommandButton = forwardRef<HTMLButtonElement, VoiceCommandButtonProps>(
  function VoiceCommandButton(
    { kit, labels, showPrivacy = true, disabled, style, onClick, ...props },
    ref,
  ) {
    const [state, setState] = useState<KitState>(() => kit.getState());
    const [error, setError] = useState<SpeechProviderError | null>(null);

    useEffect(() => {
      setState(kit.getState());
      setError(null);
      return kit.subscribe(event => {
        if (event.type === 'statechange') setState(event.state);
        if (event.type === 'error') setError(event.error);
      });
    }, [kit]);

    const supported = kit.isSupported();
    const active = state === 'listening' || state === 'paused';
    const busy = state === 'starting' || state === 'stopping';
    const label = labels?.[state] ?? DEFAULT_LABELS[state];

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      if (active) kit.stop();
      else kit.start();
      onClick?.(event);
    };

    return (
      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 6 }}>
        <button
          {...props}
          ref={ref}
          type="button"
          data-state={state}
          aria-pressed={active}
          aria-label={label}
          disabled={disabled || !supported || busy}
          onClick={handleClick}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            border: '1px solid #64748b',
            borderRadius: 999,
            background: active ? '#0f172a' : '#ffffff',
            color: active ? '#ffffff' : '#0f172a',
            padding: '10px 16px',
            font: 'inherit',
            cursor: disabled || !supported || busy ? 'not-allowed' : 'pointer',
            opacity: disabled || !supported ? 0.55 : 1,
            ...style,
          }}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="17" x2="12" y2="22" />
            <line x1="8" y1="22" x2="16" y2="22" />
          </svg>
          <span>{label}</span>
        </button>
        <span role="status" aria-live="polite" style={{ color: '#64748b', fontSize: 12 }}>
          {error
            ? `Voice error: ${error.message}`
            : `${state}${showPrivacy ? ` · processing: ${kit.privacy}` : ''}`}
        </span>
      </span>
    );
  },
);
