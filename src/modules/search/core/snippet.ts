export const HIT_START = '\uE000';

export const HIT_END = '\uE001';

export type SnippetPart = { text: string; hit: boolean };

export function snippetParts(headline: string): SnippetPart[] {
  const [before = '', ...hits] = headline
    .replaceAll(/\s+/g, ' ')
    .trim()
    .split(HIT_START);
  return [
    ...part(before, false),
    ...hits.flatMap((chunk) => {
      const [hit = '', after = ''] = chunk.split(HIT_END);
      return [...part(hit, true), ...part(after, false)];
    }),
  ];
}

function part(text: string, hit: boolean): SnippetPart[] {
  return text ? [{ text, hit }] : [];
}
