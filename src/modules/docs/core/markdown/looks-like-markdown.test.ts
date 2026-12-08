import { describe, expect, test } from 'vitest';

import { hasInlineMarkdown, looksLikeMarkdown } from './looks-like-markdown';

describe('looksLikeMarkdown', () => {
  test.each([
    ['a heading', '# Verbs'],
    ['a heading three deep', 'Verbs\n### Ser'],
    ['a list', 'Verbs\n- ser\n- estar'],
    ['a list with * or +', '* ser\n+ estar'],
    ['a numbered list', '1. ser\n2) estar'],
    ['a checklist', '- [ ] learn ser'],
    ['a quote', '> Hablar es plata'],
    ['a code block', '```\nyo soy\n```'],
    ['a code block fenced with tildes', '~~~\nyo soy\n~~~'],
    ['a table', '| yo | soy |\n| --- | --- |\n| tú | eres |'],
    ['a table with no pipes at its edges', 'yo | soy\n:-- | --:'],
    ['a card', '<details>\n<summary>¿ser?</summary>\n\nto be\n\n</details>'],
    ['bold in a single line', 'Say **hola** first'],
    ['strikethrough', 'Say ~~adiós~~ hola'],
    ['inline code', 'Type `ser` here'],
    ['a link', 'See [RAE](https://www.rae.es)'],
    ['a link to a doc here', 'See [verbs](/docs/0193f9d2)'],
  ])('%s is Markdown', (_, text) => {
    expect(looksLikeMarkdown(text)).toBe(true);
  });

  test.each([
    ['plain text', 'Hablo español todos los días.\nY tú?'],
    ['stars in arithmetic', '2 * 3 * 4 = 24'],
    ['underscores in a name', 'snake_case_name'],
    ['single stars and underscores alone', 'a *little* _stress_'],
    ['a hash with no space after it', '#spanish'],
    ['a Python prompt', '>>> print("hola")'],
    ['bold that never closes', '**ser and estar'],
    ['powers in code', 'total = 2**10 + 3**2'],
    ['a call on an item of a list in code', 'callbacks[0](event)'],
  ])('%s is not Markdown', (_, text) => {
    expect(looksLikeMarkdown(text)).toBe(false);
  });
});

describe('hasInlineMarkdown', () => {
  test('a heading, a list or a table alone has none', () => {
    expect(
      hasInlineMarkdown('# Verbs\n- ser\n| yo | soy |\n| --- | --- |'),
    ).toBe(false);
  });

  test('bold, strikethrough, code or a link counts', () => {
    expect(
      ['**ser**', '~~ser~~', '`ser`', '[ser](https://www.rae.es)'].map(
        hasInlineMarkdown,
      ),
    ).toEqual([true, true, true, true]);
  });
});
