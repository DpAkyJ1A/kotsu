import type { JSONContent } from '@tiptap/core';
import { z } from 'zod';

import { BLOCK_ID } from './block-ids';
import { CARD } from './card-parts';
import { plainTextOf } from './plain-text';

export const SHOWN_LENGTH = 120;

export const DocAnchor = z.object({
  blockId: z.string(),
  kind: z.enum(['heading', 'card', 'text']),
  level: z.int().nullable(),
  text: z.string(),
});

export type DocAnchor = z.infer<typeof DocAnchor>;

export function anchorsIn(doc: JSONContent): DocAnchor[] {
  if (doc.type === CARD || doc.type === 'heading') {
    const anchor = anchorOf(doc);
    return anchor && anchor.text !== '' ? [anchor] : [];
  }
  return (doc.content ?? []).flatMap(anchorsIn);
}

export function anchorAt(doc: JSONContent, blockId: string): DocAnchor | null {
  if (doc.attrs?.[BLOCK_ID] === blockId) return anchorOf(doc);
  for (const child of doc.content ?? []) {
    const found = anchorAt(child, blockId);
    if (found) return found;
  }
  return null;
}

export function shownText(text: string) {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > SHOWN_LENGTH
    ? `${line.slice(0, SHOWN_LENGTH - 1).trimEnd()}…`
    : line;
}

function anchorOf(node: JSONContent): DocAnchor | null {
  const blockId: unknown = node.attrs?.[BLOCK_ID];
  if (typeof blockId !== 'string') return null;
  if (node.type === CARD) {
    const [question] = node.content ?? [];
    return {
      blockId,
      kind: 'card',
      level: null,
      text: shownText(question ? plainTextOf(question) : ''),
    };
  }
  return {
    blockId,
    kind: node.type === 'heading' ? 'heading' : 'text',
    level: node.type === 'heading' ? Number(node.attrs?.level) : null,
    text: shownText(plainTextOf(node)),
  };
}
