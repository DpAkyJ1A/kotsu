import type { Node, Schema } from '@tiptap/pm/model';

import { BODY_CELL, HEADER_CELL, TABLE } from './table-parts';

const LINES = ['paragraph', 'heading'];
const PIPE = '|';
const TAB = '\t';
const DIVIDER = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

type Line = Node[];

export function tableFromLines(blocks: Node[], schema: Schema): Node | null {
  if (!blocks.every((block) => LINES.includes(block.type.name))) return null;
  const lines = blocks.flatMap(linesOf).filter(isARow);
  const delimiter = delimiterOf(lines);
  const rows = lines.map((line) => cellsOf(line, delimiter, schema));
  const width = Math.max(0, ...rows.map((cells) => cells.length));
  if (width === 0) return null;
  const { nodes } = schema;
  return schema.node(
    TABLE,
    null,
    rows.map((cells, index) =>
      schema.node(
        'tableRow',
        null,
        Array.from({ length: width }, (_, column) =>
          schema.node(
            index === 0 ? HEADER_CELL : BODY_CELL,
            null,
            nodes.paragraph?.create(null, cells[column] ?? []),
          ),
        ),
      ),
    ),
  );
}

function linesOf(block: Node): Line[] {
  const lines: Line[] = [[]];
  block.forEach((inline) => {
    if (inline.type.name === 'hardBreak') lines.push([]);
    else lines.at(-1)?.push(inline);
  });
  return lines;
}

function textOf(line: Line) {
  return line.map((inline) => inline.text ?? '').join('');
}

function isARow(line: Line) {
  const text = textOf(line);
  return text.trim() !== '' && !(text.includes(PIPE) && DIVIDER.test(text));
}

function delimiterOf(lines: Line[]) {
  const texts = lines.map(textOf);
  if (texts.some((text) => text.includes(PIPE))) return PIPE;
  if (texts.some((text) => text.includes(TAB))) return TAB;
  return null;
}

function cellsOf(line: Line, delimiter: string | null, schema: Schema) {
  const cells = (delimiter ? split(line, delimiter, schema) : [line]).map(
    (cell) => trimmed(cell, schema),
  );
  const text = textOf(line).trim();
  const dropsFirst = delimiter === PIPE && text.startsWith(PIPE);
  const dropsLast = delimiter === PIPE && text.endsWith(PIPE) && text !== PIPE;
  return cells.slice(dropsFirst ? 1 : 0, dropsLast ? -1 : undefined);
}

function split(line: Line, delimiter: string, schema: Schema): Line[] {
  const cells: Line[] = [[]];
  for (const inline of line) {
    if (!inline.isText || !inline.text?.includes(delimiter)) {
      cells.at(-1)?.push(inline);
      continue;
    }
    inline.text.split(delimiter).forEach((piece, index) => {
      if (index > 0) cells.push([]);
      if (piece) cells.at(-1)?.push(schema.text(piece, inline.marks));
    });
  }
  return cells;
}

function trimmed(cell: Line, schema: Schema): Line {
  return cell
    .map((inline, index) => {
      if (!inline.isText || !inline.text) return inline;
      let text = inline.text;
      if (index === 0) text = text.trimStart();
      if (index === cell.length - 1) text = text.trimEnd();
      return text ? schema.text(text, inline.marks) : null;
    })
    .filter((inline) => inline !== null);
}
