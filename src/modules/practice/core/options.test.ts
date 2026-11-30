import { describe, expect, test } from 'vitest';

import { FIRST_OPTIONS, optionsOf } from './options';

describe('optionsOf', () => {
  test('mixes the sets and favours weak cards before the first change', () => {
    expect(optionsOf(null)).toEqual({ mix: true, favourWeak: true });
    expect(FIRST_OPTIONS).toEqual({ mix: true, favourWeak: true });
  });

  test('reads the options stored on this device', () => {
    const stored = { mix: false, favourWeak: true };

    expect(optionsOf(JSON.stringify(stored))).toEqual(stored);
  });

  test.each([
    ['text that is not JSON', '{mix'],
    ['one option missing', JSON.stringify({ mix: false })],
    [
      'an option that is not on or off',
      JSON.stringify({ mix: 'yes', favourWeak: true }),
    ],
  ])('falls back to the first options on %s', (_, stored) => {
    expect(optionsOf(stored)).toEqual(FIRST_OPTIONS);
  });
});
