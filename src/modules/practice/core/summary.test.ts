import { describe, expect, test } from 'vitest';

import type { SessionCard } from './session';
import { summaryOf } from './summary';
import { deckCard, sessionOf, STARTED_AT } from './testing';

function inDoc(card: SessionCard, doc: string): SessionCard {
  return { ...card, itemId: doc.toLowerCase(), doc };
}

function answeredAfter(card: SessionCard, minutes: number): SessionCard {
  return {
    ...card,
    answeredAt: new Date(STARTED_AT.getTime() + minutes * 60_000),
  };
}

describe('summaryOf', () => {
  test('counts every answer of the deck', () => {
    const summary = summaryOf(
      sessionOf([
        deckCard(0, 'got_it'),
        deckCard(1, 'got_it'),
        deckCard(2, 'review'),
        deckCard(3, 'skip'),
      ]),
    );

    expect(summary).toMatchObject({
      cards: 4,
      counts: { gotIt: 2, review: 1, skipped: 1 },
    });
  });

  test('gives each doc its got-it share, in the order the deck met them', () => {
    const summary = summaryOf(
      sessionOf([
        inDoc(deckCard(0, 'review'), 'Travel'),
        inDoc(deckCard(1, 'got_it'), 'Kitchen'),
        inDoc(deckCard(2, 'got_it'), 'Travel'),
        inDoc(deckCard(3, 'skip'), 'Kitchen'),
      ]),
    );

    expect(summary.sets).toEqual([
      { itemId: 'travel', shelf: 'Spanish', doc: 'Travel', cards: 2, gotIt: 1 },
      {
        itemId: 'kitchen',
        shelf: 'Spanish',
        doc: 'Kitchen',
        cards: 2,
        gotIt: 1,
      },
    ]);
  });

  test('times the session from its start to the last answer, in whole minutes', () => {
    const summary = summaryOf(
      sessionOf([
        answeredAfter(deckCard(0, 'got_it'), 3),
        answeredAfter(deckCard(1, 'got_it'), 13.6),
        answeredAfter(deckCard(2, 'review'), 9),
      ]),
    );

    expect(summary.minutes).toBe(14);
  });

  test('a session answered within half a minute took zero minutes', () => {
    const summary = summaryOf(
      sessionOf([answeredAfter(deckCard(0, 'got_it'), 0.4)]),
    );

    expect(summary.minutes).toBe(0);
  });

  test('a deck with no answer yet took zero minutes', () => {
    expect(summaryOf(sessionOf([deckCard(0)])).minutes).toBe(0);
  });
});
