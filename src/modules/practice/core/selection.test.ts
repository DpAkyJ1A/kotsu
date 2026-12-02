import { describe, expect, test } from 'vitest';

import {
  canMix,
  cardsToDraw,
  countFromText,
  countIn,
  FIRST_COUNT,
  keyedCount,
  matchesPreset,
  minutesFor,
  mostCardsFrom,
  pickedSets,
  selectionOf,
  withAdded,
  withCount,
  withRemoved,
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

describe('withRemoved', () => {
  test('drops the set and keeps the others in order', () => {
    const selection = [
      { ...KITCHEN, count: 3 },
      { ...SPANISH, count: 5 },
      { ...TRAVEL, count: 2 },
    ];

    expect(withRemoved(selection, SPANISH)).toEqual([
      { ...KITCHEN, count: 3 },
      { ...TRAVEL, count: 2 },
    ]);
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

describe('pickedSets', () => {
  test('names each chosen set in the order chosen, with its shelf colour and count', () => {
    const selection = [
      { ...INTERVIEW, count: 2 },
      { ...SPANISH, count: 5 },
      { ...KITCHEN, count: 7 },
    ];

    expect(pickedSets(selection, SHELVES)).toEqual([
      {
        set: INTERVIEW,
        name: 'Interview',
        color: 'teal',
        count: 2,
        isOnTop: false,
      },
      {
        set: SPANISH,
        name: 'Spanish',
        color: 'violet',
        count: 5,
        isOnTop: false,
      },
      {
        set: KITCHEN,
        name: 'Kitchen',
        color: 'violet',
        count: 7,
        isOnTop: true,
      },
    ]);
  });

  test('puts a doc chosen on top of its shelf right under the shelf', () => {
    const selection = [
      { ...KITCHEN, count: 7 },
      { ...INTERVIEW, count: 2 },
      { ...TRAVEL, count: 1 },
      { ...SPANISH, count: 5 },
    ];

    expect(
      pickedSets(selection, SHELVES).map(({ name, isOnTop }) => [
        name,
        isOnTop,
      ]),
    ).toEqual([
      ['Interview', false],
      ['Spanish', false],
      ['Kitchen', true],
      ['Travel', true],
    ]);
  });

  test('keeps a doc on its own when its shelf is not chosen', () => {
    expect(pickedSets([{ ...KITCHEN, count: 7 }], SHELVES)).toEqual([
      {
        set: KITCHEN,
        name: 'Kitchen',
        color: 'violet',
        count: 7,
        isOnTop: false,
      },
    ]);
  });

  test('leaves out a set that is no longer on the shelves', () => {
    expect(pickedSets([{ itemId: 'gone', count: 3 }], SHELVES)).toEqual([]);
  });
});

describe('canMix', () => {
  test('needs two sets, as one set has nothing to mix with', () => {
    expect(canMix([])).toBe(false);
    expect(canMix([{ ...KITCHEN, count: 3 }])).toBe(false);
    expect(
      canMix([
        { ...KITCHEN, count: 3 },
        { ...TRAVEL, count: 2 },
      ]),
    ).toBe(true);
  });
});

describe('countFromText', () => {
  test('reads a whole number typed in', () => {
    expect(countFromText(' 12 ', 20)).toBe(12);
  });

  test('caps the number at the most the set can give', () => {
    expect(countFromText('35', 20)).toBe(20);
  });

  test.each(['', '0', '-3', '2.5', 'abc'])('ignores %j', (text) => {
    expect(countFromText(text, 20)).toBeUndefined();
  });
});

describe('keyedCount', () => {
  test('steps by one with the arrows, within one and the most', () => {
    expect(keyedCount('ArrowUp', 5, 20)).toBe(6);
    expect(keyedCount('ArrowDown', 5, 20)).toBe(4);
    expect(keyedCount('ArrowUp', 20, 20)).toBe(20);
    expect(keyedCount('ArrowDown', 1, 20)).toBe(1);
  });

  test('goes to one with Home and to the most with End', () => {
    expect(keyedCount('Home', 5, 20)).toBe(1);
    expect(keyedCount('End', 5, 20)).toBe(20);
  });

  test('leaves other keys alone', () => {
    expect(keyedCount('a', 5, 20)).toBeUndefined();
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
