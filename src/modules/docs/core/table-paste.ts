const BLOCKS = new Set([
  'P',
  'DIV',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'LI',
  'UL',
  'OL',
  'BLOCKQUOTE',
  'PRE',
]);

export function withPlainCells(html: string) {
  if (!/<t[dh][\s>]/i.test(html)) return html;
  const page = new DOMParser().parseFromString(html, 'text/html');
  for (const table of page.querySelectorAll('table')) unmerge(table);
  for (const cell of page.querySelectorAll('td, th')) {
    cell.innerHTML = linesOf(cell).join('<br>');
  }
  return page.body.innerHTML;
}

function unmerge(table: HTMLTableElement) {
  const rows = [...table.rows];
  const grid: (Slot | undefined)[][] = rows.map(() => []);
  rows.forEach((row, rowIndex) => {
    let column = 0;
    for (const cell of row.cells) {
      while (grid[rowIndex]?.[column]) column += 1;
      const rowsDown = Math.min(
        Math.max(1, cell.rowSpan),
        rows.length - rowIndex,
      );
      for (let down = 0; down < rowsDown; down += 1) {
        for (let across = 0; across < cell.colSpan; across += 1) {
          const slots = grid[rowIndex + down];
          if (slots)
            slots[column + across] = { cell, isItsOwn: down + across === 0 };
        }
      }
      column += cell.colSpan;
    }
  });
  rows.forEach((row, rowIndex) => {
    row.replaceChildren(
      ...Array.from(grid[rowIndex] ?? [], (slot) =>
        slot?.isItsOwn ? plain(slot.cell) : emptyCellLike(slot?.cell ?? row),
      ),
    );
  });
}

type Slot = { cell: HTMLTableCellElement; isItsOwn: boolean };

function plain(cell: HTMLTableCellElement) {
  cell.removeAttribute('colspan');
  cell.removeAttribute('rowspan');
  return cell;
}

function emptyCellLike(element: Element) {
  return element.ownerDocument.createElement(
    element.tagName === 'TH' ? 'th' : 'td',
  );
}

function linesOf(element: Element): string[] {
  const lines: string[] = [];
  let inline = '';
  for (const child of element.childNodes) {
    if (child instanceof Element && BLOCKS.has(child.tagName)) {
      lines.push(inline, ...linesOf(child));
      inline = '';
    } else if (child instanceof Element) {
      inline += child.outerHTML;
    } else if (child.nodeType === Node.TEXT_NODE) {
      inline += escaped(child.textContent ?? '');
    }
  }
  return [...lines, inline].filter((line) => line.trim() !== '');
}

function escaped(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
