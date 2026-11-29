import { describe, expect, test } from 'vitest';

import { docIdIn, docPath } from './doc-path';

const ID = '0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f';

describe('docIdIn', () => {
  test('reads the id back from the path of a doc', () => {
    expect(docIdIn(docPath(ID))).toBe(ID);
  });

  test.each([
    ['another page', '/shelves'],
    ['an id that is not a uuid', '/docs/spanish'],
    ['a deeper path', `/docs/${ID}/edit`],
    ['a path with a query', `/docs/${ID}?view=wide`],
    ['a full address', `https://kotsu.app/docs/${ID}`],
  ])('gives nothing for %s', (_, path) => {
    expect(docIdIn(path)).toBeNull();
  });
});
