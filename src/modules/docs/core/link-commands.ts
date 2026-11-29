import { type Editor, getMarkRange, type Range } from '@tiptap/core';
import type { EditorState } from '@tiptap/pm/state';

import { LINK } from './doc-link';

type LinkTarget = { href: string; text: string };

export function linkRangeAt(state: EditorState, position: number) {
  const type = state.schema.marks[LINK];
  if (type === undefined) return null;
  return getMarkRange(state.doc.resolve(position), type) ?? null;
}

export function linkAround(state: EditorState) {
  const { from, to, empty } = state.selection;
  const link = linkRangeAt(state, from);
  if (link === null) return null;
  const isAround = empty
    ? link.from < from && from < link.to
    : link.from <= from && to <= link.to;
  return isAround ? link : null;
}

export function rangeToLink(state: EditorState): Range {
  const { from, to } = state.selection;
  return linkAround(state) ?? { from, to };
}

export function hrefAt(state: EditorState, position: number) {
  const marks = state.doc.nodeAt(position)?.marks ?? [];
  const href: unknown = marks.find(({ type }) => type.name === LINK)?.attrs
    .href;
  return typeof href === 'string' ? href : null;
}

export function linkTo(
  editor: Editor,
  range: Range,
  { href, text }: LinkTarget,
) {
  const chain = editor.chain().focus();
  if (range.from === range.to) {
    chain.insertContentAt(range.from, {
      type: 'text',
      text,
      marks: [{ type: LINK, attrs: { href } }],
    });
  } else {
    chain.setTextSelection(range).setLink({ href }).setTextSelection(range.to);
  }
  chain.run();
}

export function unlink(editor: Editor, range: Range) {
  editor
    .chain()
    .focus()
    .setTextSelection(range)
    .unsetMark(LINK)
    .setTextSelection(range.to)
    .run();
}
