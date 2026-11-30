import { describe, expect, test } from 'vitest';

import {
  cardsBehind,
  currentCardOf,
  decisionOn,
  progressOf,
  tallyOf,
  withResult,
} from './deck';
import type { Session, SessionCard } from './session';

function deckCard(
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

function session(cards: SessionCard[], finished = false): Session {
  return { id: 'session', presetName: null, finished, cards };
}

describe('currentCardOf', () => {
  test('is the first card without an answer, so a skipped one stays behind', () => {
    const deck = session([
      deckCard(0, 'got_it'),
      deckCard(1, 'skip'),
      deckCard(2),
      deckCard(3),
    ]);

    expect(currentCardOf(deck)?.position).toBe(2);
  });

  test('is none once every card has an answer, or once the session is finished', () => {
    expect(currentCardOf(session([deckCard(0, 'review')]))).toBeUndefined();
    expect(currentCardOf(session([deckCard(0)], true))).toBeUndefined();
  });
});

describe('withResult', () => {
  test('answers one card and leaves the others', () => {
    const deck = session([deckCard(0), deckCard(1)]);

    expect(withResult(deck, { position: 1, result: 'got_it' }).cards).toEqual([
      deckCard(0),
      deckCard(1, 'got_it'),
    ]);
  });

  test('an undone card is the current one again', () => {
    const deck = session([
      deckCard(0, 'review'),
      deckCard(1, 'got_it'),
      deckCard(2),
    ]);

    const undone = withResult(deck, { position: 1, result: null });

    expect(currentCardOf(undone)?.position).toBe(1);
  });
});

describe('decisionOn', () => {
  test("keeps the card's status from before the answer, for its undo", () => {
    expect(decisionOn(deckCard(3), 'got_it')).toEqual({
      position: 3,
      front: 'question 3',
      result: 'got_it',
      previousStatus: 'review',
    });
  });
});

describe('progressOf', () => {
  test('counts the answered cards and numbers the current one', () => {
    const deck = session([deckCard(0, 'skip'), deckCard(1), deckCard(2)]);

    expect(progressOf(deck)).toEqual({ answered: 1, total: 3, current: 2 });
  });

  test('stays on the last number once every card is answered', () => {
    const deck = session([deckCard(0, 'got_it'), deckCard(1, 'review')]);

    expect(progressOf(deck)).toEqual({ answered: 2, total: 2, current: 2 });
  });
});

describe('tallyOf', () => {
  test('counts the cards to review and the ones known, not the skipped ones', () => {
    const deck = session([
      deckCard(0, 'review'),
      deckCard(1, 'got_it'),
      deckCard(2, 'got_it'),
      deckCard(3, 'skip'),
      deckCard(4),
    ]);

    expect(tallyOf(deck)).toEqual({ review: 1, gotIt: 2 });
  });
});

describe('cardsBehind', () => {
  test('counts the cards still waiting under the current one', () => {
    expect(
      cardsBehind(
        session([deckCard(0, 'skip'), deckCard(1), deckCard(2), deckCard(3)]),
      ),
    ).toBe(2);
    expect(cardsBehind(session([deckCard(0, 'got_it'), deckCard(1)]))).toBe(0);
    expect(cardsBehind(session([deckCard(0, 'got_it')]))).toBe(0);
  });
});
