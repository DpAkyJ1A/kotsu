import type { Node } from '@tiptap/pm/model';

import type { Anchor } from '@/lib/doc-path';

import { QUOTE_LEAF } from './anchor-at-the-caret';
import { BLOCK_ID } from './block-ids';

type Range = { from: number; to: number };

type Placed = { node: Node; position: number };

export type FoundAnchor = { block: Range; phrase: Range | null };

export function findAnchor(
  doc: Node,
  { blockId, quote }: Anchor,
): FoundAnchor | null {
  const block = blockWithId(doc, blockId);
  if (block === null) return null;
  return {
    block: { from: block.position, to: block.position + block.node.nodeSize },
    phrase: quote ? phraseIn(block, quote) : null,
  };
}

function blockWithId(doc: Node, blockId: string) {
  const found: Placed[] = [];
  doc.descendants((node, position) => {
    if (found.length > 0) return false;
    if (node.attrs[BLOCK_ID] === blockId) found.push({ node, position });
    return !node.isTextblock;
  });
  return found[0] ?? null;
}

function phraseIn(block: Placed, quote: string) {
  for (const { node, position } of textblocksIn(block)) {
    const offset = node
      .textBetween(0, node.content.size, undefined, QUOTE_LEAF)
      .indexOf(quote);
    if (offset >= 0) {
      const from = position + 1 + offset;
      return { from, to: from + quote.length };
    }
  }
  return null;
}

function textblocksIn({ node: block, position }: Placed) {
  if (block.isTextblock) return [{ node: block, position }];
  const found: Placed[] = [];
  block.descendants((node, inside) => {
    if (!node.isTextblock) return true;
    found.push({ node, position: position + 1 + inside });
    return false;
  });
  return found;
}
