import { fc, test as propertyTest } from '@fast-check/vitest';
import { describe, expect, test } from 'vitest';

import type { CardStatus } from '@/lib/card-statuses';

import { type Candidate, draw, type DrawOptions, type Random } from './draw';

const FAVOUR_WEAK: DrawOptions = {
  mix: true,
  favourWeak: true,
  seen: new Set(),
};

const UNIFORM: DrawOptions = { ...FAVOUR_WEAK, favourWeak: false };

const MIX_OFF: DrawOptions = { ...FAVOUR_WEAK, mix: false };

const DRAWS = 200_000;

function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function cards(prefix: string, ...statuses: CardStatus[]): Candidate[] {
  return statuses.map((status, index) => ({
    id: `${prefix}${String(index)}`,
    status,
  }));
}

function shareOfFirstPicks(
  candidates: Candidate[],
  options: DrawOptions,
): Record<string, number> {
  const random = seeded(1);
  const picks: Record<string, number> = {};
  for (let run = 0; run < DRAWS; run++) {
    const [id] = draw([{ count: 1, cards: candidates }], options, random);
    if (id !== undefined) picks[id] = (picks[id] ?? 0) + 1 / DRAWS;
  }
  return picks;
}

function inDocumentOrder(deck: string[], candidates: Candidate[]) {
  return deck.every((id, index) => id === candidates[index]?.id);
}

const setsOfOverlappingCards = fc.array(
  fc.record({
    count: fc.integer({ min: 1, max: 12 }),
    cards: fc.uniqueArray(
      fc.record({
        id: fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'),
        status: fc.constantFrom<CardStatus>('new', 'review', 'got_it'),
      }),
      { selector: ({ id }) => id, maxLength: 10 },
    ),
  }),
  { minLength: 1, maxLength: 4 },
);

describe('draw', () => {
  propertyTest.prop([
    setsOfOverlappingCards,
    fc.boolean(),
    fc.boolean(),
    fc.integer(),
  ])(
    'never puts a card in the deck twice, even when sets share cards',
    (sets, mix, favourWeak, seed) => {
      const deck = draw(
        sets,
        { mix, favourWeak, seen: new Set() },
        seeded(seed),
      );

      expect(new Set(deck).size).toBe(deck.length);
    },
  );

  propertyTest.prop([setsOfOverlappingCards, fc.integer()])(
    'draws from separate sets as many cards as asked, or all a set has',
    (sets, seed) => {
      const separate = sets.map(({ count, cards: setCards }, set) => ({
        count,
        cards: setCards.map((card) => ({
          ...card,
          id: `${String(set)}${card.id}`,
        })),
      }));

      expect(draw(separate, FAVOUR_WEAK, seeded(seed))).toHaveLength(
        separate.reduce(
          (total, { count, cards: setCards }) =>
            total + Math.min(count, setCards.length),
          0,
        ),
      );
    },
  );

  test('takes all of a set when it has fewer cards than asked', () => {
    const kitchen = cards('k', 'new', 'review');

    expect(
      draw([{ count: 5, cards: kitchen }], FAVOUR_WEAK, seeded(7)).toSorted(),
    ).toEqual(['k0', 'k1']);
  });

  test("a shelf chosen after its doc draws from the cards the doc didn't take", () => {
    const doc = cards('k', 'new', 'new');
    const shelf = [...doc, ...cards('t', 'new', 'new')];

    const deck = draw(
      [
        { count: 2, cards: doc },
        { count: 2, cards: shelf },
      ],
      FAVOUR_WEAK,
      seeded(3),
    );

    expect(deck.toSorted()).toEqual(['k0', 'k1', 't0', 't1']);
  });

  test('with Favour weak on, picks review, new and got it cards about 4 : 3 : 1', () => {
    const share = shareOfFirstPicks(
      cards('c', 'review', 'new', 'got_it'),
      FAVOUR_WEAK,
    );

    expect(share.c0).toBeCloseTo(4 / 8, 2);
    expect(share.c1).toBeCloseTo(3 / 8, 2);
    expect(share.c2).toBeCloseTo(1 / 8, 2);
  });

  test('with Favour weak on, a card seen in the last two sessions weighs a tenth', () => {
    const share = shareOfFirstPicks(cards('c', 'review', 'review'), {
      ...FAVOUR_WEAK,
      seen: new Set(['c1']),
    });

    expect(share.c0).toBeCloseTo(10 / 11, 2);
    expect(share.c1).toBeCloseTo(1 / 11, 2);
  });

  test('with Favour weak off, picks every card equally, whatever its status or whether it was seen', () => {
    const share = shareOfFirstPicks(cards('c', 'review', 'new', 'got_it'), {
      ...UNIFORM,
      seen: new Set(['c0']),
    });

    expect(share.c0).toBeCloseTo(1 / 3, 2);
    expect(share.c1).toBeCloseTo(1 / 3, 2);
    expect(share.c2).toBeCloseTo(1 / 3, 2);
  });

  test('with Mix off, plays the sets in the order chosen', () => {
    const kitchen = cards('k', 'new', 'new', 'new');
    const travel = cards('t', 'new', 'new', 'new');

    const deck = draw(
      [
        { count: 3, cards: travel },
        { count: 3, cards: kitchen },
      ],
      MIX_OFF,
      seeded(5),
    );

    expect(deck.slice(0, 3).toSorted()).toEqual(['t0', 't1', 't2']);
    expect(deck.slice(3).toSorted()).toEqual(['k0', 'k1', 'k2']);
  });

  test('with Mix off, shuffles the cards within each set', () => {
    const kitchen = cards('k', 'new', 'new', 'new', 'new', 'new');
    const random = seeded(11);

    const decks = Array.from({ length: 20 }, () =>
      draw([{ count: 5, cards: kitchen }], MIX_OFF, random),
    );

    expect(decks.some((deck) => !inDocumentOrder(deck, kitchen))).toBe(true);
  });

  test('weights choose which cards are drawn, not their order: a weak card leads only half the time', () => {
    const pair = cards('c', 'review', 'got_it');
    const random = seeded(17);
    let reviewFirst = 0;

    for (let run = 0; run < DRAWS; run++) {
      const [first] = draw([{ count: 2, cards: pair }], MIX_OFF, random);
      if (first === 'c0') reviewFirst += 1 / DRAWS;
    }

    expect(reviewFirst).toBeCloseTo(1 / 2, 2);
  });

  test('with Mix on, deals the sets into each other', () => {
    const kitchen = cards('k', 'new', 'new', 'new');
    const travel = cards('t', 'new', 'new', 'new');
    const random = seeded(13);

    const decks = Array.from({ length: 20 }, () =>
      draw(
        [
          { count: 3, cards: kitchen },
          { count: 3, cards: travel },
        ],
        FAVOUR_WEAK,
        random,
      ),
    );

    expect(
      decks.some((deck) => deck.slice(0, 3).some((id) => id.startsWith('t'))),
    ).toBe(true);
  });
});
