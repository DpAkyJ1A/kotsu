const SPACE_ENTITIES: Record<string, string> = { ' ': '&#32;', '\t': '&#9;' };

export function escapedText(text: string) {
  return escaped(text, /[\\*_`~[]/g);
}

export function escapedLinkText(text: string) {
  return escaped(text, /[\\*_`~[\]()]/g);
}

function escaped(text: string, markdownCharacters: RegExp) {
  return text
    .replace(markdownCharacters, '\\$&')
    .replace(/&(?=#?\w+;)/g, '\\&')
    .replace(/<(?=[A-Za-z/!?])/g, '&lt;');
}

export function codeSpan(text: string) {
  const longestRun = Math.max(
    0,
    ...(text.match(/`+/g) ?? []).map((run) => run.length),
  );
  const fence = '`'.repeat(longestRun + 1);
  const needsPadding =
    text.startsWith('`') || text.endsWith('`') || /^ .*[^ ].* $/s.test(text);
  const padding = needsPadding ? ' ' : '';
  return `${fence}${padding}${text}${padding}${fence}`;
}

export function withSafeEdges(markdown: string) {
  return withKeptEdgeSpaces(markdown)
    .replace(/^[#>+-]/, '\\$&')
    .replace(/^(\d+)([.)])/, '$1\\$2')
    .replace(/(?<!\\)#$/, '\\#');
}

export function withKeptEdgeSpaces(markdown: string) {
  return markdown
    .replace(/^[ \t]/, (space) => SPACE_ENTITIES[space] ?? space)
    .replace(/[ \t]$/, (space) => SPACE_ENTITIES[space] ?? space);
}
