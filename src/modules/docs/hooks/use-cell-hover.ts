import { type MouseEvent, useEffect, useRef, useState } from 'react';

import type { CellIndex } from '../core/table-caret';

const LEAVE_DELAY_MS = 250;

export function useCellHover() {
  const [cell, setCell] = useState<CellIndex | null>(null);
  const leaving = useRef<number>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(leaving.current);
    },
    [],
  );

  const onMouseMove = ({ target }: MouseEvent) => {
    window.clearTimeout(leaving.current);
    const found = cellIndexOf(target);
    if (found) setCell((current) => (isSame(current, found) ? current : found));
  };

  const onMouseLeave = () => {
    leaving.current = window.setTimeout(() => {
      setCell(null);
    }, LEAVE_DELAY_MS);
  };

  return { cell, onMouseMove, onMouseLeave };
}

function cellIndexOf(target: EventTarget): CellIndex | null {
  const cell = target instanceof Element ? target.closest('td, th') : null;
  const row = cell?.parentElement;
  if (!(cell instanceof HTMLTableCellElement)) return null;
  if (!(row instanceof HTMLTableRowElement)) return null;
  return { row: row.rowIndex, column: cell.cellIndex };
}

function isSame(a: CellIndex | null, b: CellIndex) {
  return a?.row === b.row && a.column === b.column;
}
