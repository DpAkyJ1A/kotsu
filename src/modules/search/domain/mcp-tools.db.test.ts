import { describe, expect } from 'vitest';

import { dbTest as test } from '@/server/db/testing';
import { callTool, connectAs } from '@/server/mcp/testing';

import { searchTool } from './mcp-tools';
import { insertCard, insertDoc, insertShelf, signIn } from './testing';

describe('search', () => {
  test('finds shelves, docs and cards, a doc with the text around the words as one line', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Spanish verbs');
    const doc = await insertDoc(
      ada,
      shelf,
      'Past tense',
      'Most verbs are regular, a few are not.',
    );
    const found = await insertCard(ada, doc, 'irregular verbs', 'ser, ir');

    const searched = await callTool(
      await connectAs(ada, [searchTool]),
      'search',
      { q: 'verb' },
    );

    expect(searched.isError).toBe(false);
    expect(JSON.parse(searched.text)).toEqual({
      shelves: [{ id: shelf, name: 'Spanish verbs', color: 'teal' }],
      items: [
        {
          id: doc,
          kind: 'doc',
          title: 'Past tense',
          shelfName: 'Spanish verbs',
          snippet: 'Most verbs are regular',
        },
      ],
      cards: [
        {
          id: found.id,
          itemId: doc,
          blockId: found.blockId,
          front: 'irregular verbs',
          docTitle: 'Past tense',
        },
      ],
    });
  });
});
