import type { Session, SessionCard } from './session';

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
    shelf: 'Spanish',
    color: 'violet',
    doc: 'Kitchen',
  };
}

export function sessionOf(cards: SessionCard[], finished = false): Session {
  return { id: 'session', presetName: null, finished, cards };
}
