import { describe, expect, test } from 'vitest';

import {
  cardsToDraw,
  countIn,
  FIRST_COUNT,
  matchesPreset,
  minutesFor,
  mostCardsFrom,
  selectionOf,
  withAdded,
  withCount,
} from './selection';
import type { ShelfSet } from './setup';
import { MAX_CARDS_PER_SET } from './source';

const KITCHEN = { itemId: 'kitchen' };
const TRAVEL = { itemId: 'travel' };
const SPANISH = { shelfId: 'spanish' };
const INTERVIEW = { itemId: 'interview' };

const SHELVES: ShelfSet[] = [
  {
    id: 'spanish',
    name: 'Spanish',
    color: 'violet',
    counts: { cards: 30, review: 0, new: 30 },
    docs: [
      {
        id: 'kitchen',
        title: 'Kitchen',
        counts: { cards: 20, review: 0, new: 20 },
      },
      {
        id: 'travel',
        title: 'Travel',
        counts: { cards: 10, review: 0, new: 10 },
      },
    ],
  },
  {
    id: 'jobs',
    name: 'Jobs',
    color: 'teal',
    counts: { cards: 4, review: 1, new: 3 },
    docs: [
      {
        id: 'interview',
        title: 'Interview',
        counts: { cards: 4, review: 1, new: 3 },
      },
    ],
  },
];

describe('withAdded', () => {
  test('adds a set after the ones chosen before it, with ten cards', () => {
    const selection = withAdded([{ ...SPANISH, count: 3 }], {
      set: KITCHEN,
      cards: 20,
    });

    expect(selection).toEqual([
      { ...SPANISH, count: 3 },
      { ...KITCHEN, count: FIRST_COUNT },
    ]);
    expect(FIRST_COUNT).toBe(10);
  });

  test('takes every card of a set that has fewer than ten', () => {
    expect(withAdded([], { set: INTERVIEW, cards: 4 })).toEqual([
      { ...INTERVIEW, count: 4 },
    ]);
  });
});

describe('withCount', () => {
  test('changes the count of a set and keeps the order it was chosen in', () => {
    const selection = withCount(
      [
        { ...KITCHEN, count: 10 },
        { ...TRAVEL, count: 5 },
      ],
      { set: KITCHEN, count: 11 },
    );

    expect(selection).toEqual([
      { ...KITCHEN, count: 11 },
      { ...TRAVEL, count: 5 },
    ]);
  });

  test('drops a set when its count goes below one', () => {
    expect(
      withCount([{ ...KITCHEN, count: 1 }], { set: KITCHEN, count: 0 }),
    ).toEqual([]);
  });

  test('tells a doc from a shelf with the same id', () => {
    const selection = withCount(
      [
        { itemId: 'same', count: 2 },
        { shelfId: 'same', count: 2 },
      ],
      { set: { shelfId: 'same' }, count: 0 },
    );

    expect(selection).toEqual([{ itemId: 'same', count: 2 }]);
  });
});

describe('countIn', () => {
  test('is the count of a chosen set and nothing for the others', () => {
    const selection = [{ ...TRAVEL, count: 5 }];

    expect(countIn(selection, TRAVEL)).toBe(5);
    expect(countIn(selection, KITCHEN)).toBeUndefined();
  });
});

describe('mostCardsFrom', () => {
  test(`is every card of a set, up to ${String(MAX_CARDS_PER_SET)}`, () => {
    expect(mostCardsFrom(20)).toBe(20);
    expect(mostCardsFrom(MAX_CARDS_PER_SET + 1)).toBe(MAX_CARDS_PER_SET);
  });
});

describe('cardsToDraw', () => {
  test('adds up the counts of the chosen sets', () => {
    const selection = [
      { ...KITCHEN, count: 10 },
      { ...INTERVIEW, count: 2 },
    ];

    expect(cardsToDraw(selection, SHELVES)).toBe(12);
  });

  test('a doc and its shelf together never count a card twice', () => {
    const selection = [
      { ...TRAVEL, count: 10 },
      { ...SPANISH, count: 30 },
    ];

    expect(cardsToDraw(selection, SHELVES)).toBe(30);
  });

  test('a shelf before its doc counts the most the deck can hold', () => {
    const selection = [
      { ...SPANISH, count: 5 },
      { ...TRAVEL, count: 10 },
    ];

    expect(cardsToDraw(selection, SHELVES)).toBe(15);
  });

  test('two docs of a shelf hold only their own cards', () => {
    const selection = [
      { ...KITCHEN, count: 15 },
      { ...TRAVEL, count: 10 },
    ];

    expect(cardsToDraw(selection, SHELVES)).toBe(25);
  });

  test('is zero before a set is chosen', () => {
    expect(cardsToDraw([], SHELVES)).toBe(0);
  });
});

describe('selectionOf', () => {
  test('keeps the sets in their order, leaves out the ones gone from the set-up and stops a count at the cards a set has', () => {
    expect(
      selectionOf(
        [
          { ...TRAVEL, count: 25 },
          { itemId: 'gone', count: 5 },
          { ...SPANISH, count: 12 },
        ],
        SHELVES,
      ),
    ).toEqual([
      { ...TRAVEL, count: 10 },
      { ...SPANISH, count: 12 },
    ]);
  });
});

describe('matchesPreset', () => {
  const preset = {
    id: 'daily',
    name: 'Daily mix',
    mix: true,
    favourWeak: false,
    sources: [
      { ...KITCHEN, count: 5 },
      { ...SPANISH, count: 3 },
    ],
  };
  const options = { mix: true, favourWeak: false };

  test('matches the same sets, in the same order, with the same counts and options', () => {
    expect(
      matchesPreset(preset, { selection: preset.sources, options }, SHELVES),
    ).toBe(true);
  });

  test.each([
    [
      'another count',
      [
        { ...KITCHEN, count: 6 },
        { ...SPANISH, count: 3 },
      ],
    ],
    [
      'another order',
      [
        { ...SPANISH, count: 3 },
        { ...KITCHEN, count: 5 },
      ],
    ],
    ['a set less', [{ ...KITCHEN, count: 5 }]],
  ])('does not match %s', (_, selection) => {
    expect(matchesPreset(preset, { selection, options }, SHELVES)).toBe(false);
  });

  test('does not match other options', () => {
    expect(
      matchesPreset(
        preset,
        { selection: preset.sources, options: { ...options, mix: false } },
        SHELVES,
      ),
    ).toBe(false);
  });

  test('matches what loading it gives when a set is gone or smaller now', () => {
    const shrunk = {
      ...preset,
      sources: [
        { ...TRAVEL, count: 25 },
        { itemId: 'gone', count: 5 },
      ],
    };

    expect(
      matchesPreset(
        shrunk,
        { selection: [{ ...TRAVEL, count: 10 }], options },
        SHELVES,
      ),
    ).toBe(true);
  });
});

describe('minutesFor', () => {
  test.each([
    [26, 15],
    [10, 6],
    [1, 1],
  ])('%i cards take about %i min', (cards, minutes) => {
    expect(minutesFor(cards)).toBe(minutes);
  });
});
