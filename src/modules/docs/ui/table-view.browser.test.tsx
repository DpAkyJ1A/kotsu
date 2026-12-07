import type { TiptapEditorHTMLElement } from '@tiptap/core';
import { EditorContent } from '@tiptap/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { type Locator, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { IntlTestProvider } from '@/i18n/testing';
import { TooltipProvider } from '@/ui/tooltip';
import { TOUCH_SCREEN } from '@/ui/use-media-query';

import { DocBody } from '../core/doc-body';
import { useDocEditor } from '../hooks/use-doc-editor';

afterEach(() => {
  vi.restoreAllMocks();
});

function Body() {
  const editor = useDocEditor(null, { goTo: vi.fn(), copyLink: vi.fn() });
  return (
    <TooltipProvider delayDuration={0}>
      <EditorContent editor={editor} />
    </TooltipProvider>
  );
}

async function renderNewDoc() {
  const screen = await render(
    <IntlTestProvider>
      <Body />
    </IntlTestProvider>,
  );
  const body = screen.getByRole('textbox', { name: 'Doc text' });
  await expect.element(body).toHaveFocus();
  return body;
}

async function renderDocWithATable() {
  const body = await renderNewDoc();
  await userEvent.keyboard('/table');
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => body.element().querySelector('table')).not.toBeNull();
  return body;
}

function rowsOf(body: Locator) {
  return [...body.element().querySelectorAll('tr')].map((row) =>
    [...row.children].map((cell) => cell.textContent),
  );
}

function blocksOf(body: Locator) {
  return [...body.element().children].map((block) =>
    block.querySelector('table') ? 'table' : block.tagName.toLowerCase(),
  );
}

function editorOf(body: Locator) {
  const { editor } = body.element() as TiptapEditorHTMLElement;
  if (!editor) throw new Error('The body has no editor');
  return editor;
}

async function typeInCells(...cells: string[]) {
  for (const [index, cell] of cells.entries()) {
    if (index > 0) await userEvent.keyboard('{Tab}');
    if (cell) await userEvent.keyboard(cell);
  }
}

function touchScreen(list: MediaQueryList) {
  return new Proxy(list, {
    get: (target, name) => {
      if (name === 'matches') return true;
      const value: unknown = Reflect.get(target, name);
      return typeof value === 'function'
        ? (value.bind(target) as unknown)
        : value;
    },
  });
}

function cellAt(body: Locator, row: number, column: number) {
  const cell = body.element().querySelectorAll('tr')[row]?.children[column];
  if (!cell) throw new Error(`No cell at ${String(row)}, ${String(column)}`);
  return cell;
}

function pointAt(cell: Element) {
  cell.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
}

function pointFrom(cell: Element, to: Element) {
  cell.dispatchEvent(
    new MouseEvent('mouseout', { bubbles: true, relatedTarget: to }),
  );
}

async function paste(body: Locator, html: string) {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/html', html);
  body
    .element()
    .dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true }),
    );
  await expect.poll(() => body.element().querySelector('table')).not.toBeNull();
}

const HANDLES = { row: 'Row actions', column: 'Column actions' } as const;

async function pick(
  body: Locator,
  [row, column]: [number, number],
  handle: keyof typeof HANDLES,
  item: string,
) {
  pointAt(cellAt(body, row, column));
  await userEvent.click(page.getByRole('button', { name: HANDLES[handle] }));
  await userEvent.click(page.getByRole('menuitem', { name: item }));
}

describe('a new table', () => {
  test('“/table” puts a header row and two rows of three cells, the caret in the first cell, an empty line under it', async () => {
    const body = await renderDocWithATable();

    await userEvent.keyboard('Verb');

    expect(rowsOf(body)).toEqual([
      ['Verb', '', ''],
      ['', '', ''],
      ['', '', ''],
    ]);
    expect(body.element().querySelectorAll('th')).toHaveLength(3);
    expect(blocksOf(body)).toEqual(['table', 'p']);
  });

  test('Tab goes from cell to cell, and from the last cell adds a row', async () => {
    const body = await renderDocWithATable();

    await typeInCells('verb', 'yo', 'tú', 'ser', 'soy', 'eres');
    await typeInCells('', 'estar', 'estoy', 'estás', 'ir');

    expect(rowsOf(body)).toEqual([
      ['verb', 'yo', 'tú'],
      ['ser', 'soy', 'eres'],
      ['estar', 'estoy', 'estás'],
      ['ir', '', ''],
    ]);
  });

  test('Enter breaks the line inside the cell', async () => {
    const body = await renderDocWithATable();

    await userEvent.keyboard('one{Enter}two');

    expect(rowsOf(body)[0]).toEqual(['onetwo', '', '']);
    expect(body.element().querySelector('th br')).not.toBeNull();
  });

  test('Enter with whole cells selected leaves them as they are', async () => {
    const body = await renderDocWithATable();
    await typeInCells('verb', 'yo');
    pointAt(cellAt(body, 0, 0));
    await userEvent.click(page.getByRole('button', { name: HANDLES.row }));
    await userEvent.keyboard('{Escape}');
    expect(body.element().querySelectorAll('.selectedCell')).toHaveLength(3);

    await userEvent.keyboard('{Enter}');

    expect(rowsOf(body)).toEqual([
      ['verb', 'yo', ''],
      ['', '', ''],
      ['', '', ''],
    ]);
  });

  test('“---” typed in a cell stays text', async () => {
    const body = await renderDocWithATable();

    await userEvent.keyboard('--- ');

    expect(rowsOf(body)[0]).toEqual(['--- ', '', '']);
  });

  test('a selection that takes in a table makes no card', async () => {
    const body = await renderDocWithATable();
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');

    await userEvent.keyboard(
      '{ControlOrMeta>}{Shift>}{Enter}{/Shift}{/ControlOrMeta}',
    );

    expect(blocksOf(body)).toEqual(['table', 'p']);
  });

  test('in a cell, the slash menu offers only text and a link', async () => {
    await renderDocWithATable();

    await userEvent.keyboard('/');

    const menu = page.getByRole('listbox', { name: 'Blocks' });
    await expect.element(menu).toBeVisible();
    expect(
      menu
        .getByRole('option')
        .elements()
        .map(({ textContent }) => textContent),
    ).toEqual([
      expect.stringContaining('Text') as string,
      expect.stringContaining('Link') as string,
    ]);
  });
});

describe('the buttons around a table', () => {
  test('the + at the right adds a column and the one at the bottom a row, each taking the caret', async () => {
    const body = await renderDocWithATable();

    await userEvent.click(page.getByRole('button', { name: 'Add a column' }));
    await userEvent.keyboard('vos');
    await userEvent.click(page.getByRole('button', { name: 'Add a row' }));
    await userEvent.keyboard('ir');

    expect(rowsOf(body)).toEqual([
      ['', '', '', 'vos'],
      ['', '', '', ''],
      ['', '', '', ''],
      ['ir', '', '', ''],
    ]);
  });

  test('a cell under the pointer shows the handles of its row and its column, gone once the pointer leaves the table', async () => {
    const body = await renderDocWithATable();
    const rowHandle = page.getByRole('button', { name: HANDLES.row });

    await expect.element(rowHandle).not.toBeInTheDocument();

    pointAt(cellAt(body, 1, 2));
    await expect.element(rowHandle).toBeInTheDocument();
    await expect
      .element(page.getByRole('button', { name: HANDLES.column }))
      .toBeInTheDocument();

    const lineUnder = body.element().querySelector(':scope > p');
    if (lineUnder) pointFrom(cellAt(body, 1, 2), lineUnder);
    await expect.element(rowHandle).not.toBeInTheDocument();
  });

  test('on a touch screen the handles stand by the caret’s cell, as there is no pointer to hover with', async () => {
    const matchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      query === TOUCH_SCREEN
        ? touchScreen(matchMedia(query))
        : matchMedia(query),
    );
    const screen = await render(
      <IntlTestProvider>
        <Body />
      </IntlTestProvider>,
    );
    const body = screen.getByRole('textbox', { name: 'Doc text' });
    await userEvent.click(body);
    await userEvent.keyboard('/table{Enter}');
    const rowHandle = page.getByRole('button', { name: HANDLES.row });

    await expect.element(rowHandle).toBeInTheDocument();
    await expect
      .element(page.getByRole('button', { name: HANDLES.column }))
      .toBeInTheDocument();

    editorOf(body).commands.setTextSelection(
      editorOf(body).state.doc.content.size - 1,
    );
    await expect.element(rowHandle).not.toBeInTheDocument();
  });

  test('a handle under the pointer marks out the line it acts on', async () => {
    const body = await renderDocWithATable();
    pointAt(cellAt(body, 1, 1));
    const band = (kind: string) =>
      document.querySelector(`[data-line-band="${kind}"]`);

    await userEvent.hover(page.getByRole('button', { name: HANDLES.row }));

    expect(band('row')).not.toBeNull();
    expect(band('column')).toBeNull();

    await userEvent.hover(page.getByRole('button', { name: HANDLES.column }));

    expect(band('row')).toBeNull();
    expect(band('column')).not.toBeNull();
  });

  test('a click on a row handle selects the whole row', async () => {
    const body = (await renderDocWithATable()).element();
    const row = body.querySelectorAll('tr')[1];

    pointAt(row?.children[0] ?? body);
    await userEvent.click(page.getByRole('button', { name: HANDLES.row }));

    await expect
      .poll(() => [...body.querySelectorAll('.selectedCell')])
      .toEqual([...(row?.children ?? [])]);
  });

  test('a click on a column handle selects the whole column', async () => {
    const body = (await renderDocWithATable()).element();

    pointAt(body.querySelectorAll('tr')[2]?.children[1] ?? body);
    await userEvent.click(page.getByRole('button', { name: HANDLES.column }));

    await expect
      .poll(() =>
        [...body.querySelectorAll('.selectedCell')].map(
          (cell) => (cell as HTMLTableCellElement).cellIndex,
        ),
      )
      .toEqual([1, 1, 1]);
  });

  test('the row handle adds a row above and below, moves the row and deletes it', async () => {
    const body = await renderDocWithATable();
    await typeInCells('h1', 'h2', 'h3', 'a', 'b', 'c', 'd', 'e', 'f');

    await pick(body, [1, 0], 'row', 'Add a row above');
    await pick(body, [3, 0], 'row', 'Add a row below');
    expect(rowsOf(body)).toEqual([
      ['h1', 'h2', 'h3'],
      ['', '', ''],
      ['a', 'b', 'c'],
      ['d', 'e', 'f'],
      ['', '', ''],
    ]);

    await pick(body, [3, 0], 'row', 'Move up');
    await pick(body, [1, 0], 'row', 'Delete the row');
    expect(rowsOf(body)).toEqual([
      ['h1', 'h2', 'h3'],
      ['d', 'e', 'f'],
      ['a', 'b', 'c'],
      ['', '', ''],
    ]);
  });

  test('the column handle adds a column left and right, moves the column and deletes it', async () => {
    const body = await renderDocWithATable();
    await typeInCells('a', 'b', 'c');

    await pick(body, [0, 0], 'column', 'Add a column to the left');
    await pick(body, [0, 3], 'column', 'Add a column to the right');
    expect(rowsOf(body)[0]).toEqual(['', 'a', 'b', 'c', '']);

    await pick(body, [0, 1], 'column', 'Move right');
    await pick(body, [0, 0], 'column', 'Delete the column');
    expect(rowsOf(body)[0]).toEqual(['b', 'a', 'c', '']);
  });

  test('a row can’t move past the ends of the table', async () => {
    const body = await renderDocWithATable();

    pointAt(cellAt(body, 0, 0));
    await userEvent.click(page.getByRole('button', { name: HANDLES.row }));

    await expect
      .element(page.getByRole('menuitem', { name: 'Move up' }))
      .toHaveAttribute('data-disabled');
    await expect
      .element(page.getByRole('menuitem', { name: 'Move down' }))
      .not.toHaveAttribute('data-disabled');
  });

  test('the first row stays the header when a row goes above it, it moves down or it is deleted', async () => {
    const body = await renderDocWithATable();
    await typeInCells('h');
    const headerCells = () =>
      [...(body.element().querySelector('tr')?.children ?? [])].map(
        ({ tagName }) => tagName,
      );

    await pick(body, [0, 0], 'row', 'Add a row above');
    expect(headerCells()).toEqual(['TH', 'TH', 'TH']);
    await pick(body, [0, 0], 'row', 'Move down');
    expect(headerCells()).toEqual(['TH', 'TH', 'TH']);
    await pick(body, [0, 0], 'row', 'Delete the row');
    expect(headerCells()).toEqual(['TH', 'TH', 'TH']);
    expect(body.element().querySelectorAll('th')).toHaveLength(3);
  });

  test('a handle’s menu deletes the whole table', async () => {
    const body = await renderDocWithATable();

    await pick(body, [1, 1], 'column', 'Delete the table');

    expect(blocksOf(body)).toEqual(['p']);
  });
});

describe('pasting', () => {
  test('a table with merged cells and set widths comes in as plain cells the doc can save', async () => {
    const body = await renderNewDoc();

    await paste(
      body,
      '<table><tr><th colspan="2" style="width:300px">Verb</th></tr><tr><td width="120"><p>ser</p><p>to be</p></td><td><ul><li>soy</li></ul></td></tr></table>',
    );

    expect(blocksOf(body)).toEqual(['table', 'p']);
    expect(rowsOf(body)).toEqual([
      ['Verb', ''],
      ['serto be', 'soy'],
    ]);
    expect(body.element().querySelectorAll('td br')).toHaveLength(1);
    expect(DocBody.safeParse(editorOf(body).getJSON()).success).toBe(true);
  });

  test('a cell merged down leaves empty cells under it, so the columns stay in line, and comments in a cell are no text', async () => {
    const body = await renderNewDoc();

    await paste(
      body,
      '<table><tr><th>verb</th><th>yo</th><th>tú</th></tr><tr><td rowspan="2">ser</td><td>soy<!--[if gte mso 9]>Word<![endif]--></td><td>eres</td></tr><tr><td>era</td><td>eras</td></tr></table>',
    );

    expect(rowsOf(body)).toEqual([
      ['verb', 'yo', 'tú'],
      ['ser', 'soy', 'eres'],
      ['', 'era', 'eras'],
    ]);
  });
});
