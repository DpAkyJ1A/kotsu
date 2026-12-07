import type { JSONContent } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { describe, expect, test } from 'vitest';

import { DOC_SCHEMA } from './doc-schema';
import { tableFromLines } from './lines-to-table';

const BOLD = { type: 'bold' };

function text(value: string, ...marks: { type: string }[]): JSONContent {
  return { type: 'text', text: value, ...(marks.length ? { marks } : {}) };
}

function line(...content: (JSONContent | string)[]): Node {
  return DOC_SCHEMA.nodeFromJSON({
    type: 'paragraph',
    content: content.map((part) =>
      typeof part === 'string' ? text(part) : part,
    ),
  });
}

function rowsOf(table: Node | null) {
  const rows: string[][] = [];
  table?.forEach((row) => {
    const cells: string[] = [];
    row.forEach((cell) => cells.push(cell.textContent));
    rows.push(cells);
  });
  return rows;
}

function cellTypesOf(table: Node | null) {
  const types: string[] = [];
  table?.forEach((row) => {
    types.push(row.firstChild?.type.name ?? '');
  });
  return types;
}

describe('tableFromLines', () => {
  test('makes a row of each line and a cell between each pipe, the first row the header', () => {
    const table = tableFromLines(
      [line('# | What | Why'), line('1 | Your story | first impression')],
      DOC_SCHEMA,
    );

    expect(rowsOf(table)).toEqual([
      ['#', 'What', 'Why'],
      ['1', 'Your story', 'first impression'],
    ]);
    expect(cellTypesOf(table)).toEqual(['tableHeader', 'tableCell']);
  });

  test('skips empty lines and a Markdown divider, drops the outer pipes and fills short rows', () => {
    const table = tableFromLines(
      [
        line('| verb | yo | tú |'),
        line('|:---|:---:|---:|'),
        line(),
        line('| ser | soy |'),
      ],
      DOC_SCHEMA,
    );

    expect(rowsOf(table)).toEqual([
      ['verb', 'yo', 'tú'],
      ['ser', 'soy', ''],
    ]);
  });

  test('keeps the marks of the words in each cell', () => {
    const table = tableFromLines(
      [line(text('bold | still', BOLD), ' | plain')],
      DOC_SCHEMA,
    );

    expect(table?.firstChild?.child(1).firstChild?.toJSON()).toEqual({
      type: 'paragraph',
      attrs: { blockId: null },
      content: [text('still', BOLD)],
    });
  });

  test('splits on tabs when there is no pipe, as text copied from a spreadsheet', () => {
    expect(
      rowsOf(tableFromLines([line('a\tb'), line('c\td')], DOC_SCHEMA)),
    ).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  test('makes one column of lines with neither, and a row of each line broken with Shift+Enter', () => {
    expect(
      rowsOf(
        tableFromLines(
          [line('one', { type: 'hardBreak' }, 'two'), line('three')],
          DOC_SCHEMA,
        ),
      ),
    ).toEqual([['one'], ['two'], ['three']]);
  });

  test('makes no table of blocks that are not lines, or of empty lines only', () => {
    const list = DOC_SCHEMA.nodeFromJSON({
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [text('a | b')] }],
        },
      ],
    });

    expect(tableFromLines([line('a | b'), list], DOC_SCHEMA)).toBeNull();
    expect(tableFromLines([line(), line()], DOC_SCHEMA)).toBeNull();
  });
});
