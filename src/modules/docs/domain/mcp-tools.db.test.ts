import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import { setCardStatus } from '@/modules/cards/api';
import { createShelf } from '@/modules/shelves/api';
import { createUser } from '@/server/auth/testing';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { card } from '@/server/db/schema/cards';
import { dbTest as test } from '@/server/db/testing';
import { callTool, connectAs } from '@/server/mcp/testing';

import { createDocFromMarkdown } from './commands';
import { readDocTool } from './mcp-tools';

const NOW = new Date('2026-12-04T09:00:00Z');
const MISSING_ID = '019a9c3e-0000-7000-8000-000000000000';

function words(houseOpening: string, dogOpening: string) {
  return [
    '# Casa',
    '',
    houseOpening,
    '<summary>la casa</summary>',
    '',
    'the house',
    '',
    '</details>',
    '',
    dogOpening,
    '<summary>el perro</summary>',
    '',
    'the dog',
    '',
    '</details>',
    '',
  ].join('\n');
}

async function signIn(db: Db, email: string) {
  return ctxOf(db, await createUser(db, email), NOW);
}

describe('read_doc', () => {
  test('reads a doc as Markdown, each card marked with its status', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Spanish' });
    const doc = await createDocFromMarkdown(ada, {
      shelfId: shelf.id,
      title: 'Words',
      markdown: words('<details>', '<details>'),
    });
    const [house] = await ada.db
      .select({ id: card.id })
      .from(card)
      .where(eq(card.front, 'la casa'));
    if (!house) throw new Error('No card for la casa');
    await setCardStatus(ada, house.id, 'review');

    const read = await callTool(
      await connectAs(ada, [readDocTool]),
      'read_doc',
      { id: doc.id },
    );

    expect(read).toEqual({
      isError: false,
      text: words(
        '<details data-status="review">',
        '<details data-status="new">',
      ),
    });
  });

  test("another user's doc, or one that isn't there, is NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const bobs = await createDocFromMarkdown(bob, {
      shelfId: (await createShelf(bob, { name: 'Mine' })).id,
      title: 'Secrets',
      markdown: 'mine\n',
    });
    const client = await connectAs(ada, [readDocTool]);

    for (const id of [bobs.id, MISSING_ID]) {
      expect(await callTool(client, 'read_doc', { id })).toEqual({
        isError: true,
        text: 'NOT_FOUND',
      });
    }
  });
});
