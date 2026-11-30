import type { JSONContent } from '@tiptap/core';

import { BLOCK_ID } from './block-ids';
import { CARD } from './card-parts';

export const PREVIEW_LENGTH = 600;

type Kept = { nodes: JSONContent[]; left: number };
type Cut = { node: JSONContent; left: number };

export function previewBlocks(blocks: JSONContent[]): JSONContent[] {
  return keptWithin(blocks, PREVIEW_LENGTH).nodes;
}

function keptWithin(nodes: JSONContent[], budget: number): Kept {
  const kept: JSONContent[] = [];
  let left = budget;
  for (const node of nodes) {
    if (left <= 0) break;
    const cut = cutToFit(node, left);
    kept.push(cut.node);
    left = cut.left;
  }
  return { nodes: kept, left };
}

function cutToFit(withId: JSONContent, budget: number): Cut {
  const node = withoutBlockId(withId);
  if (node.text !== undefined) {
    const characters = Array.from(node.text).slice(0, budget);
    return {
      node: { ...node, text: characters.join('') },
      left: budget - characters.length,
    };
  }
  const children =
    node.type === CARD ? node.content?.slice(0, 1) : node.content;
  if (children === undefined) return { node, left: budget - 1 };
  const inside = keptWithin(children, budget - 1);
  return { node: { ...node, content: inside.nodes }, left: inside.left };
}

function withoutBlockId(node: JSONContent): JSONContent {
  if (node.attrs?.[BLOCK_ID] === undefined) return node;
  const attrs = Object.fromEntries(
    Object.entries(node.attrs).filter(([name]) => name !== BLOCK_ID),
  );
  return { ...node, attrs };
}
