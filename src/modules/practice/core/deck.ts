import type { CardStatus } from '@/lib/card-statuses';
import type { ReviewResult } from '@/lib/review-results';

import type { Session, SessionCard } from './session';

export type Decision = {
  position: number;
  front: string;
  result: ReviewResult;
  previousStatus: CardStatus;
};

export type ResultChange = {
  position: number;
  result: ReviewResult | null;
};

export function currentCardOf({ finished, cards }: Session) {
  return finished ? undefined : cards.find(({ result }) => result === null);
}

export function decisionOn(card: SessionCard, result: ReviewResult): Decision {
  return {
    position: card.position,
    front: card.front,
    result,
    previousStatus: card.status,
  };
}

export function withResult(
  session: Session,
  { position, result }: ResultChange,
): Session {
  return {
    ...session,
    cards: session.cards.map((card) =>
      card.position === position ? { ...card, result } : card,
    ),
  };
}

export function progressOf({ cards }: Session) {
  const total = cards.length;
  const answered = cards.filter(({ result }) => result !== null).length;
  return { answered, total, current: Math.min(answered + 1, total) };
}

export function tallyOf({ cards }: Session) {
  return {
    review: cards.filter(({ result }) => result === 'review').length,
    gotIt: cards.filter(({ result }) => result === 'got_it').length,
  };
}

export function cardsBehind(session: Session) {
  const { answered, total } = progressOf(session);
  return Math.max(0, total - answered - 1);
}
