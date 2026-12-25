import type { CommandParams, ParamSchema, VoiceCommand } from './types';

const normalizeText = (value: string): string =>
  value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

const escapeLiteral = (value: string): string =>
  value.replace(/[{}[\]+?.\\^$|]/g, '\\$&').replace(/\*/g, '\\*');

interface CompiledPhrase {
  regex: RegExp;
  paramNames: string[];
}

const compilePhrase = (phrase: string): CompiledPhrase => {
  const parts = phrase.normalize('NFKC').trim().split(/([:*][A-Za-z_][A-Za-z0-9_]*)/g);
  const paramNames: string[] = [];
  const lastIndex = parts.length - 1;
  const lastPart = parts[lastIndex] ?? '';
  const withoutEnding = lastPart.replace(/[.!?]+$/g, '');
  const relaxedEnding = withoutEnding !== lastPart && !lastPart.trimEnd().endsWith(')');

  if (relaxedEnding) {
    parts[lastIndex] = withoutEnding;
  }

  const source = parts
    .map((part, index) => {
      if (index % 2 === 1) {
        const name = part.slice(1);
        paramNames.push(name);
        return part.startsWith(':') ? '([^\\s]+)' : '(.*?)';
      }

      return escapeLiteral(part)
        .replace(/\s*\((.*?)\)\s*/g, '(?:$1)?')
        .replace(/([\p{L}\p{N}]),(?=\s+[\p{L}\p{N}])/gu, '$1,?');
    })
    .join('')
    .replace(/(\(\?:[^)]+\)\?)/g, '\\s*$1\\s*');

  return {
    regex: new RegExp(`^${source}${relaxedEnding ? '[.!?]*' : ''}$`, 'iu'),
    paramNames,
  };
};

const coerceParams = (
  raw: Record<string, string>,
  schemas: Readonly<Record<string, ParamSchema>> | undefined,
): CommandParams | null => {
  const params: CommandParams = {};

  for (const [name, value] of Object.entries(raw)) {
    const schema = schemas?.[name];

    if (!schema || schema.type === 'string') {
      params[name] = value;
      continue;
    }

    if (schema.type === 'number') {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return null;
      params[name] = parsed;
      continue;
    }

    const match = schema.values?.find(
      candidate => candidate.toLocaleLowerCase() === value.toLocaleLowerCase(),
    );
    if (!match) return null;
    params[name] = match;
  }

  return params;
};

export interface CommandMatch {
  command: VoiceCommand;
  phrase: string;
  params: CommandParams;
}

interface CompiledCommand {
  command: VoiceCommand;
  phrase: string;
  compiled: CompiledPhrase;
}

export class CommandRegistry {
  private items: CompiledCommand[] = [];

  set(commands: readonly VoiceCommand[]): void {
    this.items = [];
    this.add(commands);
  }

  add(commands: readonly VoiceCommand[]): void {
    for (const command of commands) {
      for (const phrase of [command.phrase, ...(command.aliases ?? [])]) {
        this.items.push({ command, phrase, compiled: compilePhrase(phrase) });
      }
    }
  }

  remove(phrase?: string): void {
    if (!phrase) {
      this.items = [];
      return;
    }
    const normalized = normalizeText(phrase);
    this.items = this.items.filter(item => normalizeText(item.phrase) !== normalized);
  }

  match(transcript: string, confidence: number): CommandMatch | null {
    const normalized = normalizeText(transcript);

    for (const item of this.items) {
      if (confidence < (item.command.minConfidence ?? 0)) continue;

      const result = item.compiled.regex.exec(normalized);
      if (!result) continue;

      const raw: Record<string, string> = {};
      item.compiled.paramNames.forEach((name, index) => {
        raw[name] = result[index + 1] ?? '';
      });

      const params = coerceParams(raw, item.command.params);
      if (!params) continue;

      return { command: item.command, phrase: item.phrase, params };
    }

    return null;
  }
}
