# Command contract

A command has a phrase, an optional alias list, optional parameter schemas, an optional confidence threshold, and a handler.

```ts
interface VoiceCommand {
  phrase: string;
  aliases?: readonly string[];
  params?: Readonly<Record<string, ParamSchema>>;
  minConfidence?: number;
  handler: (params: CommandParams, context: CommandContext) => void;
}
```

## Parameter types

### String

```ts
params: { query: { type: 'string' } }
```

### Number

```ts
params: { level: { type: 'number' } }
```

Invalid numeric input does not match the command.

### Enum

```ts
params: { theme: { type: 'enum', values: ['dark', 'light'] } }
```

Enum matching is case-insensitive and returns the canonical value from `values`.

## Matching rules

1. Transcripts are normalized with Unicode NFKC, trimmed, and collapsed to single spaces.
2. Commands are matched in registration order.
3. Aliases are compiled as equivalent phrases.
4. Recognition alternatives are tried in the order returned by the provider.
5. A command below its `minConfidence` is skipped.
6. Only final results execute commands; interim results are emitted for UI feedback.

## Manual fallback

```ts
voice.trigger('open dashboard');
```

`trigger()` uses the same registry and returns the matched command, or `null` when nothing matches.
