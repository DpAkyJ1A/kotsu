import {
  type CSSProperties,
  type RefObject,
  useLayoutEffect,
  useState,
} from 'react';

import type { CellIndex } from '../core/table-caret';

const HANDLE_PX = { long: 24, short: 14 };

type LinePlace = { handle: CSSProperties; band: CSSProperties };

type LinePlaces = { row: LinePlace; column: LinePlace | null };

export function useLinePlaces(
  scroller: RefObject<HTMLElement | null>,
  cell: CellIndex | null,
  version: unknown,
) {
  const [places, setPlaces] = useState<LinePlaces | null>(null);

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element || !cell) return;
    const update = () => {
      const next = placesOf(element, cell);
      setPlaces((shown) => (isSame(shown, next) ? shown : next));
    };
    update();
    const resizing = new ResizeObserver(update);
    resizing.observe(element);
    element.addEventListener('scroll', update, { passive: true });
    return () => {
      resizing.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [scroller, cell, version]);

  return cell ? places : null;
}

function placesOf(scroller: HTMLElement, cell: CellIndex): LinePlaces | null {
  const table = scroller.querySelector('table');
  const row = table?.rows[cell.row];
  const column = row?.cells[cell.column];
  if (!table || !row || !column) return null;
  const tableTop = scroller.offsetTop + table.offsetTop;
  const columnStart =
    table.offsetLeft + column.offsetLeft - scroller.scrollLeft;
  const columnMiddle = columnStart + column.offsetWidth / 2;
  const isColumnInView =
    columnMiddle >= 0 && columnMiddle <= scroller.clientWidth;
  const shownStart = Math.max(0, columnStart);
  const shownEnd = Math.min(
    scroller.clientWidth,
    columnStart + column.offsetWidth,
  );
  return {
    row: {
      handle: {
        top: tableTop + row.offsetTop + (row.offsetHeight - HANDLE_PX.long) / 2,
        left: -HANDLE_PX.short / 2,
      },
      band: {
        top: tableTop + row.offsetTop,
        left: scroller.offsetLeft,
        width: Math.min(table.offsetWidth, scroller.clientWidth),
        height: row.offsetHeight,
      },
    },
    column: isColumnInView
      ? {
          handle: {
            top: tableTop - HANDLE_PX.short / 2,
            left: scroller.offsetLeft + columnMiddle - HANDLE_PX.long / 2,
          },
          band: {
            top: tableTop,
            left: scroller.offsetLeft + shownStart,
            width: shownEnd - shownStart,
            height: table.offsetHeight,
          },
        }
      : null,
  };
}

function isSame(shown: LinePlaces | null, next: LinePlaces | null) {
  return (
    isSamePlace(shown?.row, next?.row) &&
    isSamePlace(shown?.column, next?.column)
  );
}

function isSamePlace(
  shown: LinePlace | null | undefined,
  next: LinePlace | null | undefined,
) {
  if (!shown || !next) return shown === next;
  return (
    isSameBox(shown.handle, next.handle) && isSameBox(shown.band, next.band)
  );
}

function isSameBox(shown: CSSProperties, next: CSSProperties) {
  return (
    shown.top === next.top &&
    shown.left === next.left &&
    shown.width === next.width &&
    shown.height === next.height
  );
}
