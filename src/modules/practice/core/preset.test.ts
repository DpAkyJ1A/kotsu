import { describe, expect, test } from 'vitest';

import {
  afterOnMove,
  type Preset,
  type PresetRow,
  presetsFrom,
} from './preset';

const DAILY = { id: 'daily', name: 'Daily mix', mix: true, favourWeak: true };
const EMPTY = { id: 'empty', name: 'Empty', mix: false, favourWeak: true };

describe('presetsFrom', () => {
  test('groups the sets under their presets in order, and keeps a preset without sets', () => {
    const rows: PresetRow[] = [
      { ...DAILY, source: { itemId: 'kitchen', shelfId: null, count: 5 } },
      { ...DAILY, source: { itemId: null, shelfId: 'spanish', count: 3 } },
      { ...EMPTY, source: null },
    ];

    expect(presetsFrom(rows)).toEqual([
      {
        ...DAILY,
        sources: [
          { itemId: 'kitchen', count: 5 },
          { shelfId: 'spanish', count: 3 },
        ],
      },
      { ...EMPTY, sources: [] },
    ]);
  });
});

describe('afterOnMove', () => {
  const presets: Preset[] = ['a', 'b', 'c'].map((id) => ({
    id,
    name: id,
    mix: true,
    favourWeak: true,
    sources: [],
  }));

  test.each([
    ['b', 'earlier', { after: undefined }],
    ['c', 'earlier', { after: 'a' }],
    ['a', 'later', { after: 'b' }],
    ['b', 'later', { after: 'c' }],
  ] as const)('moves %s %s: %o', (id, move, expected) => {
    expect(afterOnMove(presets, { id, move })).toEqual(expected);
  });

  test.each([
    ['a', 'earlier'],
    ['c', 'later'],
    ['gone', 'earlier'],
  ] as const)('has nowhere to move %s %s', (id, move) => {
    expect(afterOnMove(presets, { id, move })).toBe(null);
  });
});
