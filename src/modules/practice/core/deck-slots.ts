import type { ReviewResult } from '@/lib/review-results';

import type { Session, SessionCard } from './session';
import type { Release } from './swipe';

export type Flight = { position: number; result: ReviewResult; from: Release };

export type DeckSlot =
  | { role: 'flying'; card: SessionCard; flight: Flight }
  | { role: 'top' | 'next' | 'blank'; card: SessionCard };

export type SlotRole = DeckSlot['role'];

const WAITING = ['top', 'next', 'blank'] as const;

export function deckSlotsOf(
  { finished, cards }: Session,
  flights: Flight[],
): DeckSlot[] {
  const waiting = finished ? [] : cards.filter(({ result }) => result === null);
  const flying = flights.flatMap((flight) => {
    const card = cards.find(
      ({ position, result }) => position === flight.position && result !== null,
    );
    return card ? [{ role: 'flying' as const, card, flight }] : [];
  });
  const stacked = WAITING.flatMap((role, depth) => {
    const card = waiting[depth];
    return card ? [{ role, card }] : [];
  });
  return [...flying, ...stacked].toSorted(
    (one, other) => one.card.position - other.card.position,
  );
}
