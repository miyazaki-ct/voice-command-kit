# Vue 3 composable

`@austinmywork/voice-command-kit-vue` exposes the core engine as a Vue 3 composable.

```ts
import { useVoiceCommands } from '@austinmywork/voice-command-kit-vue';

const voice = useVoiceCommands({
  provider,
  commands,
  language: 'en-US',
});
```

## Returned API

- `kit`: the underlying `VoiceCommandKit` instance.
- `state`: a Vue `Ref<KitState>`.
- `error`: a Vue `Ref<SpeechProviderError | null>`.
- `supported`: whether the active provider is supported.
- `privacy`: the provider privacy classification.
- `start`, `stop`, `pause`, `resume`: engine controls.
- `trigger`: manual command fallback.
- `setCommands`: replace the active command registry.
- `setLanguage`: change the recognition language.

The composable subscribes to engine events, watches command changes, and destroys the engine when the calling component unmounts.
