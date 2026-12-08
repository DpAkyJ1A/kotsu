import { describe, expect, test } from 'vitest';

import { markdownLines, type Piece } from './markdown-lines';

function shown(markdown: string) {
  return markdownLines(markdown).map(({ pieces }) =>
    pieces.map(shownPiece).join(''),
  );
}

function shownPiece({ text, kind, styles }: Piece) {
  if (kind === 'marker') return `‹${text}›`;
  if (kind === 'address') return `«${text}»`;
  return styles.length > 0 ? `${text}{${styles.join(',')}}` : text;
}

describe('markdownLines', () => {
  test('a heading is bold, its hashes are markers', () => {
    const [heading, paragraph] = markdownLines('## When to use **ser**\nSer');

    expect(shown('## When to use **ser**')).toEqual([
      '‹## ›When to use ‹**›ser{strong}‹**›',
    ]);
    expect(heading?.isHeading).toBe(true);
    expect(paragraph?.isHeading).toBe(false);
  });

  test('list, task and quote markers hang: the wrapped text lines up after them', () => {
    const markdown = [
      '- Soy de Madrid',
      '- [ ] Ten a day',
      '> If it can change',
      '  - nested',
      '1. One',
      '   more of one',
      'plain',
    ].join('\n');

    expect(markdownLines(markdown).map(({ hangs }) => hangs)).toEqual([
      2, 6, 2, 4, 3, 3, 0,
    ]);
    expect(shown('- [x] Read the rules')).toEqual(['‹- [x] ›Read the rules']);
  });

  test('bold, italic and strike are styled, their delimiters are markers', () => {
    expect(shown('**a _b_** and ~~c~~, *d*')).toEqual([
      '‹**›a {strong}‹_›b{strong,emphasis}‹_**› and ‹~~›c{strike}‹~~›, ‹*›d{emphasis}‹*›',
    ]);
  });

  test('a link shows its text, its address is muted', () => {
    expect(
      shown('See [the **verb** tables](https://example.com/ser).'),
    ).toEqual([
      'See ‹[›the ‹**›verb{strong}‹**› tables‹](›«https://example.com/ser»‹)›.',
    ]);
  });

  test('a backslash escape is a marker followed by the plain character', () => {
    expect(shown('2 \\* 3 \\* 4 and \\_x\\_ \\# not a heading')).toEqual([
      '2 ‹\\›* 3 ‹\\›* 4 and ‹\\›_x‹\\›_ ‹\\›# not a heading',
    ]);
  });

  test('html tags of a card, a colour and an empty line are markers', () => {
    const markdown = [
      '<details>',
      '<summary>Ser?</summary>',
      'Some <span data-color="red">red</span>.',
      '- <!-- -->',
      '</details>',
    ].join('\n');

    expect(shown(markdown)).toEqual([
      '‹<details>›',
      '‹<summary>›Ser?‹</summary>›',
      'Some ‹<span data-color="red">›red‹</span>›.',
      '‹- <!-- -->›',
      '‹</details>›',
    ]);
  });

  test('table pipes are markers and the divider row is all marker', () => {
    const markdown = '| Verb | Yo |\n| --- | --- |\n| ser | **soy** \\| es |';

    expect(shown(markdown)).toEqual([
      '‹| ›Verb‹ | ›Yo‹ |›',
      '‹| --- | --- |›',
      '‹| ›ser‹ | **›soy{strong}‹**› ‹\\›| es‹ |›',
    ]);
  });

  test('nothing inside a code fence is styled, the fences are markers', () => {
    const markdown = [
      '```js',
      'const a = **1**;',
      '- not a list',
      '```',
      '> ~~~',
      '> _x_',
      '> ~~~',
      '_after_',
    ].join('\n');

    expect(shown(markdown)).toEqual([
      '‹```js›',
      'const a = **1**;',
      '- not a list',
      '‹```›',
      '‹> ~~~›',
      '‹> ›_x_',
      '‹> ~~~›',
      '‹_›after{emphasis}‹_›',
    ]);
  });

  test('only the quote or list a fence sits in is a marker on its code lines', () => {
    const markdown = [
      '```',
      '> quoted in the code',
      '  indented code',
      '```',
      '- ```',
      '  code in an item',
      '  ```',
    ].join('\n');

    expect(shown(markdown)).toEqual([
      '‹```›',
      '> quoted in the code',
      '  indented code',
      '‹```›',
      '‹- ```›',
      '‹  ›code in an item',
      '‹  ```›',
    ]);
  });

  test('backticks after three backticks make inline code, not a fence', () => {
    expect(shown('```a``b``` and more\nnext **b**')).toEqual([
      '‹```›a``b‹```› and more',
      'next ‹**›b{strong}‹**›',
    ]);
  });

  test('a cell ending in an escaped backslash keeps its pipe', () => {
    expect(shown('| a\\\\ | b |')).toEqual(['‹| ›a‹\\›\\‹ | ›b‹ |›']);
  });

  test('a long line with many marks is read in linear time', () => {
    const line = '_a_ '.repeat(20_000);
    const started = performance.now();

    expect(markdownLines(line)[0]?.pieces).toHaveLength(80_000);
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  test('inline code is not styled inside', () => {
    expect(shown('`**a**` and ``b ` c`` and **d**')).toEqual([
      '‹`›**a**‹`› and ‹``›b ` c‹``› and ‹**›d{strong}‹**›',
    ]);
  });

  test('snake_case, 2 * 3 and an unclosed star stay plain text', () => {
    expect(shown('snake_case_name, 2 * 3 * 4 and *not closed')).toEqual([
      'snake_case_name, 2 * 3 * 4 and *not closed',
    ]);
  });

  test('a horizontal rule is a marker', () => {
    expect(shown('---')).toEqual(['‹---›']);
  });

  test('an empty line is a line with no pieces, and an empty doc has no lines', () => {
    expect(markdownLines('a\n\nb\n')[1]).toEqual({
      pieces: [],
      hangs: 0,
      isHeading: false,
    });
    expect(markdownLines('')).toEqual([]);
  });
});
