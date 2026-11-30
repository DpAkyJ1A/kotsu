import type { PaletteColor } from '@/lib/palette-colors';

import type { Preset } from './preset';

export type CardCounts = { cards: number; review: number; new: number };

type DocSet = { id: string; title: string; counts: CardCounts };

export type ShelfSet = {
  id: string;
  name: string;
  color: PaletteColor;
  counts: CardCounts;
  docs: DocSet[];
};

export type Setup = { shelves: ShelfSet[]; presets: Preset[] };

export type DocSetRow = {
  shelfId: string;
  shelfName: string;
  shelfColor: PaletteColor;
} & DocSet;

export function setsByShelf(rows: readonly DocSetRow[]): ShelfSet[] {
  const shelves = new Map<string, ShelfSet>();
  for (const { shelfId, shelfName, shelfColor, ...doc } of rows) {
    const shelf = shelves.get(shelfId) ?? {
      id: shelfId,
      name: shelfName,
      color: shelfColor,
      counts: { cards: 0, review: 0, new: 0 },
      docs: [],
    };
    shelf.counts = addUp(shelf.counts, doc.counts);
    shelf.docs.push(doc);
    shelves.set(shelfId, shelf);
  }
  return [...shelves.values()];
}

function addUp(a: CardCounts, b: CardCounts): CardCounts {
  return {
    cards: a.cards + b.cards,
    review: a.review + b.review,
    new: a.new + b.new,
  };
}
