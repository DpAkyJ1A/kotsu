import type { JSONContent } from '@tiptap/core';

import { linkHrefFrom } from '../link-href';
import type { PastePlace } from '../paste-place';
import { inlineFromMarkdown } from './inline-from-markdown';
import { lexInline } from './lexer';
import { withLinkHrefs } from './link-hrefs';
import { answerBlocksOf, markdownToDoc } from './markdown-to-doc';
import { MarkdownTooDeep } from './too-deep';

type PasteOptions = { newId: () => string; origin: string };

const LINE_BREAKS = /(?:\r\n?|\n)+/;
const HARD_BREAK: JSONContent = { type: 'hardBreak' };
const SPACE: JSONContent = { type: 'text', text: ' ' };

export function markdownToPaste(
  markdown: string,
  place: PastePlace,
  { newId, origin }: PasteOptions,
): JSONContent[] | null {
  try {
    return contentOf(markdown, place, newId).map((node) =>
      withLinkHrefs(node, (href) => linkHrefFrom(href, origin) ?? href),
    );
  } catch (error) {
    if (error instanceof MarkdownTooDeep) return null;
    throw error;
  }
}

export function textToPaste(text: string, place: PastePlace): JSONContent[] {
  return placed(linesOf(text).map(plainLine), place);
}

function contentOf(
  markdown: string,
  place: PastePlace,
  newId: () => string,
): JSONContent[] {
  switch (place) {
    case 'doc':
      return markdownToDoc(markdown, { newId }).content ?? [];
    case 'answer':
      return answerBlocksOf(markdown, { newId });
    case 'cell':
    case 'question':
      return placed(linesOf(markdown).map(markdownLine), place);
  }
}

function placed(lines: JSONContent[][], place: PastePlace): JSONContent[] {
  switch (place) {
    case 'doc':
    case 'answer':
      return lines.map((content) => ({ type: 'paragraph', content }));
    case 'cell':
      return joined(lines, HARD_BREAK);
    case 'question':
      return joined(lines, SPACE);
  }
}

function linesOf(text: string) {
  return text.split(LINE_BREAKS);
}

function plainLine(line: string): JSONContent[] {
  return line ? [{ type: 'text', text: line }] : [];
}

function markdownLine(line: string): JSONContent[] {
  return inlineFromMarkdown(lexInline(line));
}

function joined(lines: JSONContent[][], between: JSONContent) {
  return lines.flatMap((line, index) => (index ? [between, ...line] : line));
}
