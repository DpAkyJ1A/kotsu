import type { PracticeOptions } from './options';
import type { Preset } from './preset';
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

export function selectionOf(
  sources: readonly Source[],
  shelves: readonly ShelfSet[],
): Selection {
  return sources.flatMap((source) => {
    const cards = cardsIn(source, shelves);
    if (cards === undefined) return [];
    return [{ ...source, count: Math.min(source.count, mostCardsFrom(cards)) }];
  });
}

export function matchesPreset(
  preset: Preset,
  { selection, options }: { selection: Selection; options: PracticeOptions },
  shelves: readonly ShelfSet[],
) {
  return (
    preset.mix === options.mix &&
    preset.favourWeak === options.favourWeak &&
    isSameSelection(selection, selectionOf(preset.sources, shelves))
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

function cardsIn(set: SetRef, shelves: readonly ShelfSet[]) {
  for (const shelf of shelves) {
    if ('shelfId' in set && shelf.id === set.shelfId) return shelf.counts.cards;
    const doc = shelf.docs.find(
      ({ id }) => 'itemId' in set && id === set.itemId,
    );
    if (doc) return doc.counts.cards;
  }
  return undefined;
}

function isSameSelection(a: Selection, b: Selection) {
  return (
    a.length === b.length &&
    a.every((source, index) => {
      const other = b[index];
      return (
        other !== undefined &&
        isSet(source, other) &&
        source.count === other.count
      );
    })
  );
}

function isSet(source: Source, set: SetRef) {
  return 'itemId' in set
    ? 'itemId' in source && source.itemId === set.itemId
    : 'shelfId' in source && source.shelfId === set.shelfId;
}
