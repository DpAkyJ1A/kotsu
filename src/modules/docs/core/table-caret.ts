import { type EditorState, TextSelection } from '@tiptap/pm/state';

import { TABLE_CELLS } from './table-parts';

export type CellIndex = { row: number; column: number };

export function isTypingInATableCell(state: EditorState) {
  return state.selection instanceof TextSelection && cellDepth(state) !== null;
}

export function cellAtTheCaret(
  state: EditorState,
  tablePosition: number,
): CellIndex | null {
  const depth = cellDepth(state);
  if (depth === null) return null;
  const { $from } = state.selection;
  if ($from.before(depth - 2) !== tablePosition) return null;
  return { row: $from.index(depth - 2), column: $from.index(depth - 1) };
}

function cellDepth({ selection: { $from } }: EditorState) {
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if (TABLE_CELLS.includes($from.node(depth).type.name)) return depth;
  }
  return null;
}
