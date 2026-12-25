# Agent Instructions

## Project

`voice-command-kit` is a TypeScript monorepo for adding typed, privacy-aware voice commands to web applications.

## Workspace layout

- `packages/core`: framework-independent command registry, engine, provider contracts, and Web Speech adapter.
- `packages/react`: React hook for the core engine.
- `packages/vue`: Vue 3 composable for the core engine.
- `packages/ui`: accessible React microphone button.
- `examples/demo`: Vite React demo and manual command playground.
- `e2e`: Playwright coverage for the demo.

## Commands

- Install: `npm ci`
- Typecheck: `npm run typecheck`
- Test: `npm test`
- Build: `npm run build`
- Demo: `npm run dev`
- E2E: `npm run test:e2e`

## Engineering rules

- Keep the core framework-independent and free of React or DOM UI dependencies.
- Keep provider behavior behind `SpeechProvider`; do not leak browser-specific types into the core API.
- Preserve manual `trigger()` behavior when speech recognition is unavailable.
- Never claim local processing unless the active provider explicitly reports `privacy: 'local'`.
- Add regression tests for parser, state-machine, and provider changes.
- Public documentation and commit messages must be English.
- Do not publish packages, push repositories, or deploy without explicit authorization.
