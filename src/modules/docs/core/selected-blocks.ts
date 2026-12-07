import type { Node } from '@tiptap/pm/model';
import type { EditorState } from '@tiptap/pm/state';

export type SelectedBlocks = { from: number; to: number; blocks: Node[] };

export function topBlocksOfTheSelection({
  selection,
  doc,
}: EditorState): SelectedBlocks | null {
  const range = selection.$from.blockRange(
    lastSelectedIn(doc, selection),
    (node) => node === doc,
  );
  if (!range) return null;
  const blocks: Node[] = [];
  for (let index = range.startIndex; index < range.endIndex; index += 1) {
    blocks.push(doc.child(index));
  }
  return { from: range.start, to: range.end, blocks };
}

function lastSelectedIn(doc: Node, { $from, $to }: EditorState['selection']) {
  const endsAtABlockStart = $to.parentOffset === 0 && $to.pos > $from.pos;
  return endsAtABlockStart ? doc.resolve($to.pos - 1) : $to;
}
