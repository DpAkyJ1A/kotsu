import { describe, expect, test } from 'vitest';

import { HIT_END, HIT_START, MAX_LEAD, snippetParts } from './snippet';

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

  test('shortens long text before the first matched word to its last words, so the word shows', () => {
    const links = Array.from(
      { length: 4 },
      () => '/docs/01a20882-9cb3-70e2-8aea-4b82ec6cb817',
    ).join(' ');

    const [lead, found] = snippetParts(`${links} notes ${hit('test')}`);

    expect(lead).toEqual({ text: '…notes ', hit: false });
    expect(found).toEqual({ text: 'test', hit: true });
  });

  test('cuts one long word before the matched word to its end', () => {
    const url = `https://example.com/${'a'.repeat(60)}`;

    const [lead] = snippetParts(`${url} ${hit('test')}`);

    expect(lead).toEqual({
      text: `…${`${url} `.slice(-MAX_LEAD)}`,
      hit: false,
    });
  });

  test('keeps short text before the matched word whole', () => {
    expect(snippetParts(`a few words ${hit('test')}`)[0]).toEqual({
      text: 'a few words ',
      hit: false,
    });
  });

  test('leaves the text after a matched word as it is', () => {
    const after = ` ${'word '.repeat(20).trim()}`;

    expect(snippetParts(`${hit('test')}${after}`)).toEqual([
      { text: 'test', hit: true },
      { text: after, hit: false },
    ]);
  });
});
