import { describe, expect, test } from 'vitest';

import { deckCommandOf } from './deck-keys';

const PLAIN = {
  code: '',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  defaultPrevented: false,
};

function press(key: string, changes: Partial<typeof PLAIN> = {}) {
  return deckCommandOf({ key, ...PLAIN, ...changes });
}

describe('deckCommandOf', () => {
  test.each([
    ['ArrowRight', 'got_it'],
    ['ArrowLeft', 'review'],
    ['ArrowUp', 'skip'],
  ] as const)('%s answers %s, as the swipe that way does', (key, result) => {
    expect(press(key)).toEqual({ type: 'answer', result });
  });

  test('Space shows or hides the answer', () => {
    expect(press(' ')).toEqual({ type: 'toggleAnswer' });
  });

  test.each([
    ['⌘Z', { metaKey: true }],
    ['Ctrl+Z', { ctrlKey: true }],
  ])('%s undoes the last answer', (_, changes) => {
    expect(press('z', { code: 'KeyZ', ...changes })).toEqual({ type: 'undo' });
  });

  test('⇧⌘Z, a plain Z and a held ⌘Z do not undo', () => {
    const z = { code: 'KeyZ', metaKey: true };
    expect(press('z', { ...z, shiftKey: true })).toBeNull();
    expect(press('z', { code: 'KeyZ' })).toBeNull();
    expect(press('z', { ...z, repeat: true })).toBeNull();
  });

  test('ArrowDown and other keys do nothing', () => {
    expect(press('ArrowDown')).toBeNull();
    expect(press('Enter')).toBeNull();
  });

  test.each([
    ['with ⌘, a browser shortcut', { metaKey: true }],
    ['with Ctrl', { ctrlKey: true }],
    ['with Alt, which goes back in history on Windows', { altKey: true }],
    ['with Shift', { shiftKey: true }],
    ['held down, so one press answers one card', { repeat: true }],
    ['already handled on the page', { defaultPrevented: true }],
  ])('an arrow does nothing %s', (_, changes) => {
    expect(press('ArrowRight', changes)).toBeNull();
  });
});
