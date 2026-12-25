# Roadmap

## Current status

- Project scaffold and npm workspaces: complete.
- Core command parser and engine: complete.
- Web Speech provider: complete.
- React adapter and accessible microphone UI: complete.
- Vue 3 composable: complete.
- Demo with real voice controls and manual playground: complete.
- Unit tests, Playwright tests, and CI workflow: complete.
- Personal npm scope migrated to `@austinmywork`: complete.
- Project migrated to the Blaxel workspace: complete.

## Environment

- Node.js 22.24.0 and npm 10.9.9 installed from official Node.js binaries.
- Playwright Chromium installed with Debian system dependencies.
- Project directory: approximately 104 MB.
- Playwright browser cache: approximately 722 MB.
- Blaxel disk remaining after setup: approximately 1.5 GB.

## Recent validation

- 2026-12-25 19:09 — `npm run typecheck` passed for core, React, UI, and demo workspaces.
- 2026-12-25 19:09 — `npm test` passed 17 core tests.
- 2026-12-25 19:11 — Vue composable SSR test passed.
- 2026-12-25 19:09 — `npm run build` passed for all packages and the production demo.
- 2026-12-25 19:09 — `npm run test:e2e` passed 5 Chromium tests with one worker.
- 2026-12-25 19:09 — ESM and CommonJS import smoke tests passed.
- 2026-12-25 19:09 — `npm audit --omit=dev` found 0 vulnerabilities.
- 2026-12-25 19:09 — Package dry runs confirmed all three publishable packages contain only `dist` and metadata.

- 2026-12-25 19:24 — Security audit passed: no secrets, old scope references, internal paths, dynamic execution, or project lifecycle scripts; Vitest upgraded to 5.1.2 and esbuild to 0.28.2; full audit reports 0 vulnerabilities.\n\n- 2026-12-25 19:27 — CI clean-checkout failure fixed by aliasing Vue tests to core source; full test, typecheck, build, E2E, and audit pass without prebuilt dist.\n\n## Next

- Add an optional local speech provider adapter with an explicit privacy contract.
- Add a Svelte adapter after the Vue path is stable.
- Add a visual command playground and provider certification fixtures.
- Perform a visual design review of the demo; functional browser tests do not replace visual sign-off.
