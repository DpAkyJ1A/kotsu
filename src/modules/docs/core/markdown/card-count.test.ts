import { describe, expect, test } from 'vitest';

import { cardCountOf } from './card-count';

describe('cardCountOf', () => {
  test('counts the cards in Markdown', () => {
    expect(
      cardCountOf(
        '# Verbs\n\n<details>\n<summary>ser</summary>\n\nto be\n\n</details>\n\n<details>\n<summary>estar</summary>\n\nto be\n\n</details>\n',
      ),
    ).toBe(2);
  });

  test('counts none in Markdown without cards', () => {
    expect(cardCountOf('# Verbs\n\n- ser\n- estar\n')).toBe(0);
  });
});
