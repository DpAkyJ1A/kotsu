import { useState } from 'react';

import {
  cardsToDraw,
  countIn,
  type Selection,
  type SetRef,
  withAdded,
  withCount,
  withRemoved,
} from '../core/selection';
import type { ShelfSet } from '../core/setup';

export function useSelection(shelves: readonly ShelfSet[]) {
  const [selection, setSelection] = useState<Selection>([]);

  return {
    sources: selection,
    cards: cardsToDraw(selection, shelves),
    countOf: (set: SetRef) => countIn(selection, set),
    add: (set: SetRef, cards: number) => {
      setSelection((current) => withAdded(current, { set, cards }));
    },
    changeCount: (set: SetRef, count: number) => {
      setSelection((current) => withCount(current, { set, count }));
    },
    remove: (set: SetRef) => {
      setSelection((current) => withRemoved(current, set));
    },
    replace: setSelection,
  };
}
