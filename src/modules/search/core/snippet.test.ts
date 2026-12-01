import { describe, expect, test } from 'vitest';

import { HIT_END, HIT_START, snippetParts } from './snippet';

const hit = (word: string) => `${HIT_START}${word}${HIT_END}`;

describe('snippetParts', () => {
  test('splits a headline into plain text and the words that matched', () => {
    expect(snippetParts(`learn the ${hit('verbs')} by heart`)).toEqual([
      { text: 'learn the ', hit: false },
      { text: 'verbs', hit: true },
      { text: ' by heart', hit: false },
    ]);
  });

  test('keeps the space between two matched words as plain text', () => {
    expect(snippetParts(`${hit('irregular')} ${hit('verbs')}`)).toEqual([
      { text: 'irregular', hit: true },
      { text: ' ', hit: false },
      { text: 'verbs', hit: true },
    ]);
  });

  test("folds the doc's line breaks into single spaces, so the snippet is one line", () => {
    expect(snippetParts(`  first line\n\n${hit('verbs')}\tlast  `)).toEqual([
      { text: 'first line ', hit: false },
      { text: 'verbs', hit: true },
      { text: ' last', hit: false },
    ]);
  });

  test('starts and ends with a matched word without empty parts around it', () => {
    expect(snippetParts(`${hit('verbs')} and ${hit('nouns')}`)).toEqual([
      { text: 'verbs', hit: true },
      { text: ' and ', hit: false },
      { text: 'nouns', hit: true },
    ]);
  });

  test('gives no parts for an empty headline', () => {
    expect(snippetParts('')).toEqual([]);
  });

  test('gives plain text alone when nothing is marked', () => {
    expect(snippetParts('just text')).toEqual([
      { text: 'just text', hit: false },
    ]);
  });
});
