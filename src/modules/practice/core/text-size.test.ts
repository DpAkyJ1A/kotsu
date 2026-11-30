import { describe, expect, test } from 'vitest';

import { isShortAnswer, questionSizeOf } from './text-size';

describe('questionSizeOf', () => {
  test.each([
    ['la cocina', 'large'],
    ['Why are you looking for a new role?', 'medium'],
    [
      'What is the difference between a controlled and an uncontrolled input in React, and when would you use each?',
      'small',
    ],
  ] as const)('sizes «%s» as %s', (front, size) => {
    expect(questionSizeOf(front)).toBe(size);
  });

  test('ignores the spaces around the question', () => {
    expect(questionSizeOf(`  ${'a'.repeat(24)}  `)).toBe('large');
  });
});

describe('isShortAnswer', () => {
  test('a word or a short line is short, its colour tags not counted', () => {
    expect(isShortAnswer('the kitchen\n')).toBe(true);
    expect(
      isShortAnswer(
        '<span data-color="green">the kitchen, a room to cook in</span>\n',
      ),
    ).toBe(true);
  });

  test('two paragraphs, a list, a quote or a long line are long', () => {
    expect(isShortAnswer('the kitchen\n\nEstoy en la cocina.\n')).toBe(false);
    expect(isShortAnswer('- the kitchen\n')).toBe(false);
    expect(isShortAnswer('1. the kitchen\n')).toBe(false);
    expect(isShortAnswer('> the kitchen\n')).toBe(false);
    expect(isShortAnswer('a'.repeat(41))).toBe(false);
  });

  test('a divider, a table row or a code fence is not a short line', () => {
    expect(isShortAnswer('---\n')).toBe(false);
    expect(isShortAnswer('| a | b |\n')).toBe(false);
    expect(isShortAnswer('```js\n')).toBe(false);
  });

  test('an empty answer is short, so the back stays centred', () => {
    expect(isShortAnswer('')).toBe(true);
  });
});
