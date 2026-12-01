import { describe, expect, test } from 'vitest';

import { anchorIn, docFindPath, docIdIn, docLinkIn, docPath } from './doc-path';

const ID = '0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f';
const BLOCK = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';

describe('docPath', () => {
  test('gives a doc its path, a block after a #, and a phrase after the block, encoded', () => {
    expect(docPath(ID)).toBe(`/docs/${ID}`);
    expect(docPath(ID, { blockId: BLOCK })).toBe(`/docs/${ID}#${BLOCK}`);
    expect(docPath(ID, { blockId: BLOCK, quote: 'el ñu, ¿y tú?' })).toBe(
      `/docs/${ID}#${BLOCK}~el%20%C3%B1u%2C%20%C2%BFy%20t%C3%BA%3F`,
    );
  });
});

describe('docFindPath', () => {
  test('gives a doc its path with the words to find after ?q=, encoded', () => {
    expect(docFindPath(ID, 'ser & estar')).toBe(`/docs/${ID}?q=ser+%26+estar`);
  });
});

describe('docLinkIn', () => {
  test.each([
    ['a doc', { docId: ID, anchor: null }],
    ['a block', { docId: ID, anchor: { blockId: BLOCK } }],
    [
      'a phrase',
      { docId: ID, anchor: { blockId: BLOCK, quote: 'ser ~ estar' } },
    ],
    [
      'a phrase with a %, brackets and an emoji',
      { docId: ID, anchor: { blockId: BLOCK, quote: '100% (ser) 😀' } },
    ],
  ])('reads back the path of %s', (_, link) => {
    expect(docLinkIn(docPath(link.docId, link.anchor))).toEqual(link);
  });
});

describe('docIdIn', () => {
  test('reads the id back from the path of a doc, with or without a place in it', () => {
    expect(docIdIn(docPath(ID))).toBe(ID);
    expect(docIdIn(docPath(ID, { blockId: BLOCK, quote: 'ser' }))).toBe(ID);
  });

  test.each([
    ['another page', '/shelves'],
    ['an id that is not a uuid', '/docs/spanish'],
    ['a deeper path', `/docs/${ID}/edit`],
    ['a path with a query', `/docs/${ID}?view=wide`],
    ['a full address', `https://kotsu.app/docs/${ID}`],
    ['a place that is not a block id', `/docs/${ID}#intro`],
    ['an empty place', `/docs/${ID}#`],
    ['a phrase that is not encoded right', `/docs/${ID}#${BLOCK}~%E0%A4%A`],
  ])('gives nothing for %s', (_, path) => {
    expect(docIdIn(path)).toBeNull();
  });
});

describe('anchorIn', () => {
  test('reads a block and a phrase from the hash of an address', () => {
    expect(anchorIn(`#${BLOCK}`)).toEqual({ blockId: BLOCK });
    expect(anchorIn(`#${BLOCK}~los%20verbos`)).toEqual({
      blockId: BLOCK,
      quote: 'los verbos',
    });
  });

  test.each([
    ['no hash', ''],
    ['a heading name', '#intro'],
    ['a block and nothing after the ~', `#${BLOCK}~`],
  ])('gives nothing for %s', (_, hash) => {
    expect(anchorIn(hash)).toBeNull();
  });
});
