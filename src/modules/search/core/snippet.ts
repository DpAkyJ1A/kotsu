import type { SnippetPart } from './search';

export const HIT_START = '';

export const HIT_END = '';

export const MAX_LEAD = 40;

export function snippetParts(headline: string): SnippetPart[] {
  const [before = '', ...hits] = headline
    .replaceAll(/\s+/g, ' ')
    .trim()
    .split(HIT_START);
  return [
    ...part(hits.length > 0 ? lead(before) : before, false),
    ...hits.flatMap((chunk) => {
      const [hit = '', after = ''] = chunk.split(HIT_END);
      return [...part(hit, true), ...part(after, false)];
    }),
  ];
}

function lead(text: string) {
  if (text.length <= MAX_LEAD) return text;
  const tail = text.slice(-MAX_LEAD);
  const wordStart = tail.indexOf(' ') + 1;
  return `…${wordStart > 0 && wordStart < tail.length ? tail.slice(wordStart) : tail}`;
}

function part(text: string, hit: boolean): SnippetPart[] {
  return text ? [{ text, hit }] : [];
}
