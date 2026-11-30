import { describe, expect, test } from 'vitest';

import { type DeckSlot, deckSlotsOf, type Flight } from './deck-slots';
import { AT_REST } from './swipe';
import { deckCard, sessionOf } from './testing';

const FIRST_GOT_IT: Flight = { position: 0, result: 'got_it', from: AT_REST };

function roles(slots: DeckSlot[]) {
  return slots.map(({ role, card }) => [role, card.position]);
}

describe('deckSlotsOf', () => {
  test('stacks the first three cards without an answer: on top, next, and a blank sheet', () => {
    const session = sessionOf([
      deckCard(0, 'got_it'),
      deckCard(1, 'skip'),
      deckCard(2),
      deckCard(3),
      deckCard(4),
      deckCard(5),
    ]);

    expect(roles(deckSlotsOf(session, []))).toEqual([
      ['top', 2],
      ['next', 3],
      ['blank', 4],
    ]);
  });

  test('keeps a decided card in the air, in deck order, until it lands', () => {
    const session = sessionOf([deckCard(0, 'got_it'), deckCard(1)]);

    expect(deckSlotsOf(session, [FIRST_GOT_IT])).toEqual([
      { role: 'flying', card: deckCard(0, 'got_it'), flight: FIRST_GOT_IT },
      { role: 'top', card: deckCard(1) },
    ]);
  });

  test('keeps the deck order whatever order the flights were sent in, so no card moves in the page', () => {
    const session = sessionOf([
      deckCard(0, 'got_it'),
      deckCard(1, 'review'),
      deckCard(2),
    ]);
    const secondReview: Flight = {
      position: 1,
      result: 'review',
      from: AT_REST,
    };

    expect(roles(deckSlotsOf(session, [secondReview, FIRST_GOT_IT]))).toEqual([
      ['flying', 0],
      ['flying', 1],
      ['top', 2],
    ]);
  });

  test('a card whose answer was taken back is on top again, even with its flight not yet called off', () => {
    const session = sessionOf([deckCard(0), deckCard(1)]);

    expect(roles(deckSlotsOf(session, [FIRST_GOT_IT]))).toEqual([
      ['top', 0],
      ['next', 1],
    ]);
  });

  test('the last card still flies once the deck is through, and a finished session shows none', () => {
    expect(
      roles(deckSlotsOf(sessionOf([deckCard(0, 'got_it')]), [FIRST_GOT_IT])),
    ).toEqual([['flying', 0]]);
    expect(deckSlotsOf(sessionOf([deckCard(0)], true), [])).toEqual([]);
  });
});
