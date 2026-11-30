import type { ShelfSet } from './setup';
import { MAX_CARDS_PER_SET, type Source } from './source';

export type SetRef = { itemId: string } | { shelfId: string };

export type Selection = readonly Source[];

export const FIRST_COUNT = 10;

const SECONDS_PER_CARD = 35;

export function countIn(selection: Selection, set: SetRef) {
  return selection.find((source) => isSet(source, set))?.count;
}

export function mostCardsFrom(cards: number) {
  return Math.min(cards, MAX_CARDS_PER_SET);
}

export function withAdded(
  selection: Selection,
  { set, cards }: { set: SetRef; cards: number },
): Selection {
  return [
    ...selection,
    { ...set, count: Math.min(FIRST_COUNT, mostCardsFrom(cards)) },
  ];
}

export function withCount(
  selection: Selection,
  { set, count }: { set: SetRef; count: number },
): Selection {
  if (count < 1) return selection.filter((source) => !isSet(source, set));
  return selection.map((source) =>
    isSet(source, set) ? { ...source, count } : source,
  );
}

export function cardsToDraw(
  selection: Selection,
  shelves: readonly ShelfSet[],
) {
  return shelves.reduce(
    (total, shelf) => total + cardsToDrawFrom(selection, shelf),
    0,
  );
}

export function minutesFor(cards: number) {
  return Math.max(1, Math.round((cards * SECONDS_PER_CARD) / 60));
}

function cardsToDrawFrom(selection: Selection, shelf: ShelfSet) {
  const shelfCount = countIn(selection, { shelfId: shelf.id });
  const chosenDocs = shelf.docs.flatMap((doc) => {
    const count = countIn(selection, { itemId: doc.id });
    return count === undefined ? [] : [{ count, cards: doc.counts.cards }];
  });
  const asked =
    (shelfCount ?? 0) + chosenDocs.reduce((sum, { count }) => sum + count, 0);
  const held =
    shelfCount === undefined
      ? chosenDocs.reduce((sum, { cards }) => sum + cards, 0)
      : shelf.counts.cards;
  return Math.min(asked, held);
}

function isSet(source: Source, set: SetRef) {
  return 'itemId' in set
    ? 'itemId' in source && source.itemId === set.itemId
    : 'shelfId' in source && source.shelfId === set.shelfId;
}
