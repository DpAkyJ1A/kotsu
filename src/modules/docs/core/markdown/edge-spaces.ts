import type { MarkedToken } from 'marked';

const LEADING_SPACES = /^[ \t]+/;
const TRAILING_SPACES = /[ \t]+$/;

export function withoutEdgeSpaces(tokens: MarkedToken[]): MarkedToken[] {
  const last = tokens.length - 1;
  return tokens.map((token, index) => {
    if (token.type !== 'text' || token.tokens?.length) return token;
    const start = index === 0 ? lengthOf(LEADING_SPACES, token.raw) : 0;
    const end = index === last ? lengthOf(TRAILING_SPACES, token.raw) : 0;
    if (!start && !end) return token;
    return {
      ...token,
      raw: token.raw.slice(start, token.raw.length - end),
      text: token.text.slice(start, token.text.length - end),
    };
  });
}

function lengthOf(spaces: RegExp, raw: string) {
  return spaces.exec(raw)?.[0].length ?? 0;
}
