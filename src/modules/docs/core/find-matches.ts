import type { Node } from '@tiptap/pm/model';

export type Match = { from: number; to: number };

const WORD = /[\p{L}\p{N}\p{M}]+/gu;

const LEAF = ' ';

export function queryWords(query: string) {
  return [...new Set(query.toLowerCase().match(WORD))];
}

export function matchesIn(doc: Node, words: readonly string[]): Match[] {
  if (words.length === 0) return [];
  const matches: Match[] = [];
  doc.descendants((node, position) => {
    if (!node.isTextblock) return true;
    const text = node.textBetween(0, node.content.size, undefined, LEAF);
    for (const { 0: word, index } of text.matchAll(WORD)) {
      if (startsWithAnyOf(word.toLowerCase(), words)) {
        const from = position + 1 + index;
        matches.push({ from, to: from + word.length });
      }
    }
    return false;
  });
  return matches;
}

export function firstMatchFrom(matches: readonly Match[], position: number) {
  if (matches.length === 0) return -1;
  const index = matches.findIndex(({ to }) => to > position);
  return index === -1 ? 0 : index;
}

function startsWithAnyOf(word: string, words: readonly string[]) {
  return words.some((start) => word.startsWith(start));
}
