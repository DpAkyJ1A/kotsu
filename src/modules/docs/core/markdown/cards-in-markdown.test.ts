import { describe, expect, test } from 'vitest';

import { hasOpenCard } from './cards-in-markdown';
import { DEEPER_THAN_THE_STACK } from './testing';
import { MarkdownTooDeep } from './too-deep';

describe('hasOpenCard', () => {
  test('cards closed on a line of their own, on one line or at the end of the answer are not open', () => {
    expect(
      hasOpenCard(
        [
          '<details>\n<summary>q</summary>\n\na\n\n</details>',
          '<details><summary>q</summary>a</details>',
          '<details><summary>q</summary>a\n\nb</details>',
        ].join('\n\n'),
      ),
    ).toBe(false);
  });

  test('a card never closed is open', () => {
    expect(hasOpenCard('<details>\n<summary>q</summary>\n\na\n')).toBe(true);
  });

  test('a card inside another, with one closing tag for the two, leaves one open', () => {
    expect(
      hasOpenCard(
        '<details>\n<summary>outer</summary>\n\n<details>\n<summary>inner</summary>\n\na\n\n</details>\n',
      ),
    ).toBe(true);
  });

  test('a card inside another, each closed at the end of its last line, leaves none open', () => {
    expect(
      hasOpenCard(
        '<details>\n<summary>outer</summary>\n\n<details><summary>inner</summary>a</details>\n\nb</details>\n',
      ),
    ).toBe(false);
  });

  test('a details tag inside a code block opens no card', () => {
    expect(hasOpenCard('```\n<details>\n```\n')).toBe(false);
  });

  test('Markdown nested deeper than the stack can hold is MarkdownTooDeep', () => {
    expect(() => hasOpenCard(`${DEEPER_THAN_THE_STACK}x`)).toThrow(
      MarkdownTooDeep,
    );
  });

  test('text with no cards has none open', () => {
    expect(hasOpenCard('# Words\n\nhablo')).toBe(false);
  });
});
