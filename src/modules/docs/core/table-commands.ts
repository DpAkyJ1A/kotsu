import type { ChainedCommands, CommandProps, Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';
import { moveTableColumn, moveTableRow, TableMap } from '@tiptap/pm/tables';

import { TABLE } from './table-parts';

export type Line = { kind: 'row' | 'column'; index: number };

export type LineAction =
  | 'addRowBefore'
  | 'addRowAfter'
  | 'moveRowUp'
  | 'moveRowDown'
  | 'deleteRow'
  | 'addColumnBefore'
  | 'addColumnAfter'
  | 'moveColumnLeft'
  | 'moveColumnRight'
  | 'deleteColumn'
  | 'deleteTable';

type LineAt = { tablePosition: number; line: Line };

type PickCell = (map: TableMap) => number | undefined;

const lastCell: PickCell = ({ map }) => map.at(-1);
const firstCellOfTheLastRow: PickCell = ({ map, width }) => map.at(-width);
const lastCellOfTheFirstRow: PickCell = ({ map, width }) => map[width - 1];

const ACTIONS: Record<
  LineAction,
  (chain: ChainedCommands, at: LineAt) => ChainedCommands
> = {
  addRowBefore: (chain) => chain.addRowBefore(),
  addRowAfter: (chain) => chain.addRowAfter(),
  moveRowUp: (chain, at) => chain.command(moveLine(at, -1)),
  moveRowDown: (chain, at) => chain.command(moveLine(at, 1)),
  deleteRow: (chain) => chain.deleteRow(),
  addColumnBefore: (chain) => chain.addColumnBefore(),
  addColumnAfter: (chain) => chain.addColumnAfter(),
  moveColumnLeft: (chain, at) => chain.command(moveLine(at, -1)),
  moveColumnRight: (chain, at) => chain.command(moveLine(at, 1)),
  deleteColumn: (chain) => chain.deleteColumn(),
  deleteTable: (chain) => chain.deleteTable(),
};

export function addRowAtTheEnd(editor: Editor, tablePosition: number) {
  editor
    .chain()
    .focus()
    .command(caretInto(tablePosition, lastCell))
    .addRowAfter()
    .command(caretInto(tablePosition, firstCellOfTheLastRow))
    .run();
}

export function addColumnAtTheEnd(editor: Editor, tablePosition: number) {
  editor
    .chain()
    .focus()
    .command(caretInto(tablePosition, lastCell))
    .addColumnAfter()
    .command(caretInto(tablePosition, lastCellOfTheFirstRow))
    .run();
}

export function selectLine(editor: Editor, at: LineAt) {
  const table = tableAt(editor.state.doc, at.tablePosition);
  if (!table) return;
  const map = TableMap.get(table);
  const [first, last] = endsOf(map, at.line);
  if (first === undefined || last === undefined) return;
  editor
    .chain()
    .focus()
    .setCellSelection({
      anchorCell: at.tablePosition + 1 + first,
      headCell: at.tablePosition + 1 + last,
    })
    .run();
}

export function canDoToLine(editor: Editor, at: LineAt, action: LineAction) {
  return ACTIONS[action](editor.can().chain(), at).run();
}

export function doToLine(editor: Editor, at: LineAt, action: LineAction) {
  ACTIONS[action](editor.chain().focus(), at).run();
}

function endsOf({ map, width, height }: TableMap, { kind, index }: Line) {
  return kind === 'row'
    ? [map[index * width], map[index * width + width - 1]]
    : [map[index], map[(height - 1) * width + index]];
}

function moveLine({ tablePosition, line }: LineAt, by: number) {
  return ({ state, dispatch }: CommandProps) => {
    const table = tableAt(state.doc, tablePosition);
    if (!table) return false;
    const { width, height } = TableMap.get(table);
    const to = line.index + by;
    const count = line.kind === 'row' ? height : width;
    if (to < 0 || to >= count) return false;
    const move = line.kind === 'row' ? moveTableRow : moveTableColumn;
    return move({ from: line.index, to, pos: tablePosition + 1 })(
      state,
      dispatch,
    );
  };
}

function caretInto(tablePosition: number, pick: PickCell) {
  return ({ tr }: CommandProps) => {
    const table = tableAt(tr.doc, tablePosition);
    if (!table) return false;
    const cell = pick(TableMap.get(table));
    if (cell === undefined) return false;
    const inside = tr.doc.resolve(tablePosition + 1 + cell + 1);
    tr.setSelection(TextSelection.near(inside));
    return true;
  };
}

function tableAt(doc: Node, position: number) {
  const node = doc.nodeAt(position);
  return node?.type.name === TABLE ? node : null;
}
