import { describe, expect, test } from 'vitest';

import { markdownLinkWithAddressAt } from './markdown-link-at';

const RAE = 'https://www.rae.es/ser';

describe('markdownLinkWithAddressAt', () => {
  test('finds the link whose address the offset is in, with its words and address', () => {
    const text = `Look it up on [the RAE](${RAE}) today`;

    expect(markdownLinkWithAddressAt(text, text.indexOf(RAE))).toEqual({
      from: 14,
      to: 14 + `[the RAE](${RAE})`.length,
      words: 'the RAE',
      href: RAE,
    });
  });

  test('takes the offset just after the closing bracket, where it was typed', () => {
    const text = `See [the RAE](${RAE})`;

    expect(markdownLinkWithAddressAt(text, text.length)).toMatchObject({
      href: RAE,
    });
  });

  test('takes a link without words', () => {
    const text = `See [](${RAE})`;

    expect(markdownLinkWithAddressAt(text, text.length)).toMatchObject({
      words: '',
      href: RAE,
    });
  });

  test('takes a range that ends past the closing bracket, an address pasted with it', () => {
    const text = `[the RAE](${RAE})`;

    expect(
      markdownLinkWithAddressAt(text, '[the RAE]('.length, text.length),
    ).toMatchObject({ href: RAE });
  });

  test('keeps one level of brackets in the address, as Markdown does', () => {
    const href = 'https://en.wikipedia.org/wiki/Ser_(verb)';
    const text = `[ser](${href})`;

    expect(markdownLinkWithAddressAt(text, 8)).toMatchObject({ href });
  });

  test('takes a link after an escaped backslash, which escapes nothing else', () => {
    const text = `\\\\[the RAE](${RAE})`;

    expect(markdownLinkWithAddressAt(text, text.length)).toMatchObject({
      words: 'the RAE',
    });
  });

  test.each([
    ['an offset before it', `See [the RAE](${RAE})`, 2, 2],
    ['an offset after it', `[the RAE](${RAE}) today`, 36, 36],
    ['an offset in its words', `[the RAE](${RAE})`, 3, 3],
    [
      'a range that holds all of it, which Tiptap links itself',
      `[the RAE](${RAE})`,
      0,
      33,
    ],
    ['brackets with nothing in them', '[the RAE]() today', 10, 10],
    ['an address with a space', '[the RAE](www.rae es) today', 12, 12],
    ['a line break in its words', `[the￼RAE](${RAE})`, 12, 12],
    ['a picture, after a !', `![the RAE](${RAE})`, 12, 12],
    ['an escaped bracket, after a \\', `\\[the RAE](${RAE})`, 12, 12],
  ])('finds nothing for %s', (_, text, from, to) => {
    expect(markdownLinkWithAddressAt(text, from, to)).toBeNull();
  });
});
