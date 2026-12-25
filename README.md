# Voice Command Kit

[![CI](https://github.com/miyazaki-ct/voice-command-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/miyazaki-ct/voice-command-kit/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/node-22%2B-339933.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/typescript-5%2B-3178c6.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/react-19-61dafb.svg)](https://react.dev/)
[![Vue](https://img.shields.io/badge/vue-3-42b883.svg)](https://vuejs.org/)
[![License: MIT](https://img.shields.io/badge/code%20license-MIT-green.svg)](LICENSE)

**Typed, privacy-aware voice commands for modern web applications.**

Voice Command Kit is a TypeScript monorepo that turns recognized speech into explicit application commands. It separates command matching, speech providers, framework bindings, and UI so the same command registry can run in a browser, in tests, or behind a custom local or cloud provider.

## Features

- Framework-independent command engine.
- Typed `string`, `number`, and `enum` parameters.
- Command aliases, optional words, named parameters, and splats.
- Confidence thresholds and alternative transcript matching.
- Pluggable `SpeechProvider` contract with explicit privacy metadata.
- Web Speech API adapter.
- Pause, resume, stop, automatic restart with backoff, and manual `trigger()` fallback.
- React hook and accessible microphone button.
- Unit tests, browser tests, and CI workflow.

## Packages

| Package | Purpose |
| --- | --- |
| `@austinmywork/voice-command-kit` | Command registry, engine, provider contracts, and Web Speech adapter. |
| `@austinmywork/voice-command-kit-react` | React hook for the core engine. |
| `@austinmywork/voice-command-kit-vue` | Vue 3 composable for the core engine. |
| `@austinmywork/voice-command-kit-ui` | Accessible React microphone button and status output. |
| `@austinmywork/voice-command-kit-demo` | Vite demo and manual command playground. |

## Quick start

### Core

```bash
npm install @austinmywork/voice-command-kit
```

```ts
import { VoiceCommandKit } from '@austinmywork/voice-command-kit';
import { WebSpeechProvider } from '@austinmywork/voice-command-kit/web-speech';

const provider = new WebSpeechProvider();

const voice = new VoiceCommandKit({
  provider,
  language: 'en-US',
  commands: [
    {
      phrase: 'open dashboard',
      aliases: ['show dashboard', 'go home'],
      handler: () => console.log('Open dashboard'),
    },
    {
      phrase: 'set theme :theme',
      params: { theme: { type: 'enum', values: ['dark', 'light'] } },
      handler: ({ theme }) => {
        document.documentElement.dataset.theme = String(theme);
      },
    },
    {
      phrase: 'search for *query',
      params: { query: { type: 'string' } },
      handler: ({ query }) => console.log('Search:', query),
    },
  ],
});

document.querySelector('#voice-button')?.addEventListener('click', () => voice.start());
```

Always start listening from an explicit user action and provide a visible listening state.

### React

```bash
npm install @austinmywork/voice-command-kit-react @austinmywork/voice-command-kit-ui
```

```tsx
import { useMemo } from 'react';
import { WebSpeechProvider } from '@austinmywork/voice-command-kit/web-speech';
import { useVoiceCommands } from '@austinmywork/voice-command-kit-react';
import { VoiceCommandButton } from '@austinmywork/voice-command-kit-ui';

export function VoiceControls() {
  const provider = useMemo(() => new WebSpeechProvider(), []);
  const commands = useMemo(
    () => [{ phrase: 'say hello', handler: () => console.log('Hello!') }],
    [],
  );
  const voice = useVoiceCommands({ provider, commands, language: 'en-US' });
  return <VoiceCommandButton kit={voice.kit} />;
}
```

## Vue

```bash
npm install @austinmywork/voice-command-kit-vue
```

```vue
<script setup lang="ts">
import { useMemo } from "vue";
import { WebSpeechProvider } from "@austinmywork/voice-command-kit/web-speech";
import { useVoiceCommands } from "@austinmywork/voice-command-kit-vue";

const provider = useMemo(() => new WebSpeechProvider(), []);
const commands = useMemo(
  () => [{ phrase: "say hello", handler: () => console.log("Hello!") }],
  [],
);

const voice = useVoiceCommands({ provider, commands, language: "en-US" });
</script>

<template>
  <button :disabled="!voice.supported" @click="voice.start">
    {{ voice.state.value === "listening" ? "Stop listening" : "Start voice control" }}
  </button>
</template>
```

## Command syntax

```ts
const commands = [
  {
    phrase: 'calculate :month stats',
    params: { month: { type: 'string' } },
    handler: ({ month }) => console.log(month),
  },
  {
    phrase: 'show me *query',
    params: { query: { type: 'string' } },
    handler: ({ query }) => console.log(query),
  },
  {
    phrase: 'say hello (to my little) friend',
    handler: () => console.log('Hello'),
  },
];
```

- `:name` captures one token.
- `*name` captures the remaining phrase.
- `(words)` marks an optional group.
- Matching is case-insensitive and Unicode-aware.
- The first matching command wins, so register specific commands before broad ones.

See [docs/commands.md](docs/commands.md) for the full contract.

## Providers and privacy

The core engine depends only on the `SpeechProvider` interface. The bundled `WebSpeechProvider` reports `privacy: 'unknown'` because browser behavior differs and some engines send audio to a remote service.

Do not claim local-only processing unless the active provider reports `privacy: 'local'`.

See [docs/providers.md](docs/providers.md) for a custom provider example.

## Browser requirements

Speech recognition requires:

- A browser that implements `SpeechRecognition` or `webkitSpeechRecognition`.
- A secure context such as HTTPS or localhost.
- User permission to use the microphone.
- A network connection when the browser uses a server-based recognition engine.

Cross-origin iframes may also require an explicit `allow="microphone"` permission.

The manual `trigger()` API works even when speech recognition is unavailable.

## Demo

```bash
npm install
npm run dev
```

The demo includes real voice controls and a manual command playground. Try:

- `open projects`
- `set theme dark`
- `search for typed commands`
- `say hello`

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Roadmap

- Optional local speech provider adapters.
- Vue and Svelte hooks.
- Visual command playground.
- Additional provider certification tests.

## License

MIT © Miyazaki
