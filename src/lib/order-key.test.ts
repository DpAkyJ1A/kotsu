import { describe, expect, test } from 'vitest';

import { keyToMove, movedAfter } from './order-key';

const rows = [
  { id: 'spanish', position: 'a0' },
  { id: 'guitar', position: 'a1' },
  { id: 'running', position: 'a2' },
];

describe('keyToMove', () => {
  test('gives a key between the row after which it goes and the next one', () => {
    expect(keyToMove(rows, { id: 'spanish', after: 'guitar' })).toBe('a1V');
  });

  test('gives a key before the first row when it goes after nothing', () => {
    expect(keyToMove(rows, { id: 'running' })).toBe('Zz');
  });

  test('gives a key past the last row when it goes after the last one', () => {
    expect(keyToMove(rows, { id: 'spanish', after: 'running' })).toBe('a3');
  });

  test('skips the moving row as the next one, so a row put back where it stands keeps its key', () => {
    expect(keyToMove(rows, { id: 'guitar', after: 'spanish' })).toBe('a1');
  });

  test('goes past a row that shares the key of the one before, as two tabs creating at once leave them', () => {
    const tied = [
      { id: 'spanish', position: 'a0' },
      { id: 'guitar', position: 'a0' },
      { id: 'running', position: 'a2' },
    ];

    expect(keyToMove(tied, { id: 'running', after: 'spanish' })).toBe('a1');
  });

  test('gives nothing when the row to go after is not among the siblings', () => {
    expect(keyToMove(rows, { id: 'spanish', after: 'cooking' })).toBe(
      undefined,
    );
  });
});

describe('movedAfter', () => {
  test('puts a row right after another one, or first after nothing', () => {
    expect(movedAfter(rows, { id: 'spanish', after: 'guitar' })).toEqual([
      rows[1],
      rows[0],
      rows[2],
    ]);
    expect(movedAfter(rows, { id: 'running' })).toEqual([
      rows[2],
      rows[0],
      rows[1],
    ]);
  });

  test('leaves the rows as they are when the moved one is gone', () => {
    expect(movedAfter(rows, { id: 'cooking', after: 'guitar' })).toEqual(rows);
  });
});
