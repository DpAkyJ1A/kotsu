import type { ReviewResult } from '@/lib/review-results';

import type { Session, SessionCard } from './session';

type ResultCounts = { gotIt: number; review: number; skipped: number };

type SummarySet = {
  itemId: string;
  shelf: string;
  doc: string;
  cards: number;
  gotIt: number;
};

export type Summary = {
  cards: number;
  minutes: number;
  counts: ResultCounts;
  sets: SummarySet[];
};

const MINUTE_MS = 60_000;

export function summaryOf({ startedAt, cards }: Session): Summary {
  return {
    cards: cards.length,
    minutes: minutesSince(startedAt, cards),
    counts: {
      gotIt: countOf(cards, 'got_it'),
      review: countOf(cards, 'review'),
      skipped: countOf(cards, 'skip'),
    },
    sets: setsOf(cards),
  };
}

function minutesSince(startedAt: Date, cards: readonly SessionCard[]) {
  const answeredAt = cards.flatMap(({ answeredAt }) =>
    answeredAt ? [answeredAt.getTime()] : [],
  );
  const lastAnswer = Math.max(startedAt.getTime(), ...answeredAt);
  return Math.round((lastAnswer - startedAt.getTime()) / MINUTE_MS);
}

function countOf(cards: readonly SessionCard[], result: ReviewResult) {
  return cards.filter((card) => card.result === result).length;
}

function setsOf(cards: readonly SessionCard[]) {
  const sets = new Map<string, SummarySet>();
  for (const { itemId, shelf, doc, result } of cards) {
    const set = sets.get(itemId) ?? { itemId, shelf, doc, cards: 0, gotIt: 0 };
    sets.set(itemId, {
      ...set,
      cards: set.cards + 1,
      gotIt: set.gotIt + (result === 'got_it' ? 1 : 0),
    });
  }
  return [...sets.values()];
}
