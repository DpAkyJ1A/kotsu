import type { Editor } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { TextSelection } from '@tiptap/pm/state';

import { tableFromLines } from './lines-to-table';
import { topBlocksOfTheSelection } from './selected-blocks';

const INTO_THE_FIRST_CELL = 4;

export function turnTheSelectedLinesIntoATable(editor: Editor) {
  const { state } = editor;
  if (state.selection.empty) return false;
  const selected = topBlocksOfTheSelection(state);
  const table = selected && tableFromLines(selected.blocks, state.schema);
  if (!selected || !table) return false;
  editor.commands.focus();
  const { tr } = editor.state;
  closeHistory(tr);
  tr.replaceWith(selected.from, selected.to, table);
  const after = selected.from + table.nodeSize;
  if (after === tr.doc.content.size) {
    tr.insert(after, state.schema.nodes.paragraph?.create() ?? []);
  }
  tr.setSelection(
    TextSelection.near(tr.doc.resolve(selected.from + INTO_THE_FIRST_CELL)),
  );
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}
