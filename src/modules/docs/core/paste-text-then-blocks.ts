import type { JSONContent } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { Fragment, type Schema, Slice } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { StepMap } from '@tiptap/pm/transform';
import type { EditorView } from '@tiptap/pm/view';

export function pasteTextThenBlocks(
  view: EditorView,
  text: JSONContent[],
  blocks: JSONContent[],
) {
  const before = view.state;
  const pastedAsText = before.tr.replaceSelection(sliceOf(before.schema, text));
  view.dispatch(closeHistory(pastedAsText).scrollIntoView());
  const pastedAsBlocks = before.tr.replaceSelection(
    sliceOf(before.schema, blocks),
  );
  view.dispatch(
    closeHistory(turnedInto(view.state.tr, pastedAsBlocks)).scrollIntoView(),
  );
}

function sliceOf(schema: Schema, content: JSONContent[]) {
  return Slice.maxOpen(Fragment.fromJSON(schema, content), false);
}

function turnedInto(tr: Transaction, target: Transaction) {
  const start = tr.doc.content.findDiffStart(target.doc.content);
  const ends = tr.doc.content.findDiffEnd(target.doc.content);
  if (start === null || ends === null) return tr;
  const overlap = Math.max(0, start - Math.min(ends.a, ends.b));
  tr.replace(
    start,
    ends.a + overlap,
    target.doc.slice(start, ends.b + overlap),
  );
  return tr.setSelection(target.selection.map(tr.doc, StepMap.empty));
}
