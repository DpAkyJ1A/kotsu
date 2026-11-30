import { expect, test } from 'vitest';

import { type DocSetRow, setsByShelf } from './setup';

const SPANISH = {
  shelfId: 'spanish',
  shelfName: 'Spanish',
  shelfColor: 'violet',
} as const;

const JOBS = {
  shelfId: 'jobs',
  shelfName: 'Jobs',
  shelfColor: 'teal',
} as const;

const ROWS: DocSetRow[] = [
  {
    ...SPANISH,
    id: 'kitchen',
    title: 'Kitchen',
    counts: { cards: 5, review: 2, new: 1 },
  },
  {
    ...SPANISH,
    id: 'travel',
    title: 'Travel',
    counts: { cards: 3, review: 0, new: 3 },
  },
  {
    ...JOBS,
    id: 'react',
    title: 'React',
    counts: { cards: 4, review: 1, new: 0 },
  },
];

test('groups docs under their shelf, in the order given', () => {
  expect(
    setsByShelf(ROWS).map(({ name, docs }) => [
      name,
      docs.map(({ title }) => title),
    ]),
  ).toEqual([
    ['Spanish', ['Kitchen', 'Travel']],
    ['Jobs', ['React']],
  ]);
});

test("a shelf's counts add up its docs' counts", () => {
  expect(setsByShelf(ROWS).map(({ counts }) => counts)).toEqual([
    { cards: 8, review: 2, new: 4 },
    { cards: 4, review: 1, new: 0 },
  ]);
});

test('no docs with cards, no sets', () => {
  expect(setsByShelf([])).toEqual([]);
});
