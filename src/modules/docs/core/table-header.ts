import type { Node } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';

import { BODY_CELL, HEADER_CELL, TABLE } from './table-parts';

export function withTheHeaderRowFirst(state: EditorState): Transaction | null {
  const { tr } = state;
  state.doc.forEach((block, offset) => {
    if (block.type.name === TABLE) retypeCells(tr, block, offset);
  });
  return tr.docChanged ? tr : null;
}

function retypeCells(tr: Transaction, table: Node, tablePosition: number) {
  const { nodes } = tr.doc.type.schema;
  table.forEach((row, rowOffset, rowIndex) => {
    const wanted = nodes[rowIndex === 0 ? HEADER_CELL : BODY_CELL];
    row.forEach((cell, cellOffset) => {
      if (!wanted || cell.type === wanted) return;
      const position = tablePosition + 1 + rowOffset + 1 + cellOffset;
      tr.setNodeMarkup(position, wanted, cell.attrs);
    });
  });
}
