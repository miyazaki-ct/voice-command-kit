import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VoiceCommandKit } from '@austinmywork/voice-command-kit';
import type {
  CommandMatch,
  KitState,
  SpeechProviderError,
  VoiceCommand,
  VoiceCommandKitOptions,
} from '@austinmywork/voice-command-kit';

export interface UseVoiceCommandsOptions extends VoiceCommandKitOptions {
  commands: readonly VoiceCommand[];
}

export interface VoiceCommandsApi {
  kit: VoiceCommandKit;
  state: KitState;
  error: SpeechProviderError | null;
  supported: boolean;
  privacy: VoiceCommandKit['privacy'];
  start: () => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  trigger: (transcript: string) => CommandMatch | null;
  setCommands: (commands: readonly VoiceCommand[]) => void;
  setLanguage: (language: string) => void;
}

export function useVoiceCommands(options: UseVoiceCommandsOptions): VoiceCommandsApi {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const kit = useMemo(
    () =>
      new VoiceCommandKit({
        ...optionsRef.current,
        commands: optionsRef.current.commands,
      }),
    [options.provider],
  );

  const disposeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [state, setState] = useState<KitState>(() => kit.getState());
  const [error, setError] = useState<SpeechProviderError | null>(null);

  useEffect(() => {
    if (disposeTimer.current) {
      clearTimeout(disposeTimer.current);
      disposeTimer.current = undefined;
    }
    setState(kit.getState());
    setError(null);

    const unsubscribe = kit.subscribe(event => {
      if (event.type === 'statechange') setState(event.state);
      if (event.type === 'error') setError(event.error);
    });

    return () => {
      unsubscribe();
      kit.abort();
      disposeTimer.current = setTimeout(() => kit.destroy(), 0);
    };
  }, [kit]);

  useEffect(() => {
    kit.setCommands(options.commands);
  }, [kit, options.commands]);

  const start = useCallback(() => kit.start(), [kit]);
  const stop = useCallback(() => kit.stop(), [kit]);
  const pause = useCallback(() => kit.pause(), [kit]);
  const resume = useCallback(() => kit.resume(), [kit]);
  const trigger = useCallback((transcript: string) => kit.trigger(transcript), [kit]);
  const setCommands = useCallback(
    (commands: readonly VoiceCommand[]) => kit.setCommands(commands),
    [kit],
  );
  const setLanguage = useCallback((language: string) => kit.setLanguage(language), [kit]);

  return {
    kit,
    state,
    error,
    supported: kit.isSupported(),
    privacy: kit.privacy,
    start,
    stop,
    pause,
    resume,
    trigger,
    setCommands,
    setLanguage,
  };
}
