import { onBeforeUnmount, ref, watch } from 'vue';
import type { Ref } from 'vue';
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
  state: Ref<KitState>;
  error: Ref<SpeechProviderError | null>;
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
  const kit = new VoiceCommandKit({
    ...options,
    commands: options.commands,
  });
  const state = ref<KitState>(kit.getState());
  const error = ref<SpeechProviderError | null>(null);

  const unsubscribe = kit.subscribe(event => {
    if (event.type === 'statechange') state.value = event.state;
    if (event.type === 'error') error.value = event.error;
  });

  watch(
    () => options.commands,
    commands => kit.setCommands(commands),
  );

  onBeforeUnmount(() => {
    unsubscribe();
    kit.destroy();
  });

  return {
    kit,
    state,
    error,
    supported: kit.isSupported(),
    privacy: kit.privacy,
    start: () => kit.start(),
    stop: () => kit.stop(),
    pause: () => kit.pause(),
    resume: () => kit.resume(),
    trigger: (transcript: string) => kit.trigger(transcript),
    setCommands: (commands: readonly VoiceCommand[]) => kit.setCommands(commands),
    setLanguage: (language: string) => kit.setLanguage(language),
  };
}
