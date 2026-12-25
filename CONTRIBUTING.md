# Contributing

Thanks for helping improve `voice-command-kit`.

## Development

1. Install dependencies with `npm ci`.
2. Create a focused branch for your change.
3. Run `npm run typecheck`, `npm test`, and `npm run build`.
4. Run `npm run test:e2e` when changing the demo or UI package.
5. Open a pull request with a clear description and validation evidence.

## Scope

Keep the core package framework-independent. Add framework bindings as separate packages. Provider-specific behavior belongs in provider packages or adapters, not in the command registry.

## Security

Do not include credentials, microphone audio, or private user data in issues or test fixtures. Report security concerns through the process in `SECURITY.md`.
