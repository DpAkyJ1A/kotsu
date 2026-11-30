import type { Node, ResolvedPos } from '@tiptap/pm/model';
import { type EditorState, NodeSelection } from '@tiptap/pm/state';

import type { Anchor } from '@/lib/doc-path';

import { BLOCK_ID } from './block-ids';
import { CARD } from './card-parts';
import { shownText } from './doc-anchors';

export const LONGEST_QUOTE = 200;

export const QUOTE_LEAF = ' ';

export type AnchorToCopy = { anchor: Anchor; text: string };

export function anchorAtTheCaret(state: EditorState): AnchorToCopy | null {
  const { selection } = state;
  if (selection instanceof NodeSelection)
    return anchorOfTheBlock(selection.node);
  const quote = quoteOf(state);
  if (quote === '') {
    const block =
      blockAround(selection.$from, isCard) ?? blockAround(selection.$from);
    return block ? anchorOfTheBlock(block) : null;
  }
  const block = blockAround(selection.$from);
  const blockId = block && idOf(block);
  return blockId ? { anchor: { blockId, quote }, text: quote } : null;
}

export function anchorOfTheBlockAt(doc: Node, position: number) {
  const block = blockAround(doc.resolve(position));
  return block ? anchorOfTheBlock(block) : null;
}

function quoteOf({ selection, doc }: EditorState) {
  const { $from, $to, empty } = selection;
  if (empty || !$from.sameParent($to) || !$from.parent.inlineContent) return '';
  const words = doc
    .textBetween($from.pos, $to.pos, undefined, QUOTE_LEAF)
    .trim();
  return Array.from(words).slice(0, LONGEST_QUOTE).join('');
}

function blockAround(
  $position: ResolvedPos,
  isWanted: (node: Node) => boolean = () => true,
) {
  for (let depth = $position.depth; depth > 0; depth--) {
    const node = $position.node(depth);
    if (idOf(node) && isWanted(node)) return node;
  }
  return null;
}

function anchorOfTheBlock(block: Node): AnchorToCopy | null {
  const blockId = idOf(block);
  if (!blockId) return null;
  const shown = isCard(block) ? block.child(0) : block;
  return {
    anchor: { blockId },
    text: shownText(shown.textBetween(0, shown.content.size, ' ', QUOTE_LEAF)),
  };
}

function idOf(node: Node) {
  const blockId: unknown = node.attrs[BLOCK_ID];
  return typeof blockId === 'string' ? blockId : null;
}

function isCard(node: Node) {
  return node.type.name === CARD;
}
