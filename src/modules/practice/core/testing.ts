import type { Session, SessionCard } from './session';

export const STARTED_AT = new Date('2026-11-30T09:00:00Z');

export function deckCard(
  position: number,
  result: SessionCard['result'] = null,
): SessionCard {
  return {
    position,
    front: `question ${String(position)}`,
    frontMarkdown: `question ${String(position)}`,
    back: `answer ${String(position)}`,
    status: 'review',
    result,
    answeredAt: result === null ? null : STARTED_AT,
    itemId: 'kitchen',
    shelf: 'Spanish',
    color: 'violet',
    doc: 'Kitchen',
  };
}

export function sessionOf(cards: SessionCard[], finished = false): Session {
  return {
    id: 'session',
    presetName: null,
    finished,
    startedAt: STARTED_AT,
    cards,
  };
}
