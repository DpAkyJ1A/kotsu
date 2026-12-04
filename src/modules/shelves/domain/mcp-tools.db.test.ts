import { describe, expect } from 'vitest';

import { createUser } from '@/server/auth/testing';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { dbTest as test } from '@/server/db/testing';
import { callTool, connectAs } from '@/server/mcp/testing';

import { createShelf } from './commands';
import { createItem } from './item-commands';
import { listShelvesTool } from './mcp-tools';

const NOW = new Date('2026-12-04T09:00:00Z');

async function signIn(db: Db, email: string) {
  return ctxOf(db, await createUser(db, email), NOW);
}

describe('list_shelves', () => {
  test("lists the user's shelves in order, each with its items in order", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const spanish = await createShelf(ada, { name: 'Spanish' });
    const jobs = await createShelf(ada, { name: 'Jobs' });
    await createShelf(ada, { name: 'Empty' });
    const verbs = await createItem(ada, {
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Verbs',
    });
    const nouns = await createItem(ada, {
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Nouns',
    });
    const applications = await createItem(ada, {
      shelfId: jobs.id,
      kind: 'sheet',
      title: 'Applications',
    });
    const bob = await signIn(db, 'bob@example.com');
    await createShelf(bob, { name: 'Mine' });

    const listed = await callTool(
      await connectAs(ada, [listShelvesTool]),
      'list_shelves',
    );

    expect(listed.isError).toBe(false);
    expect(JSON.parse(listed.text)).toEqual({
      shelves: [
        {
          id: spanish.id,
          name: 'Spanish',
          items: [
            { id: verbs.id, kind: 'doc', title: 'Verbs' },
            { id: nouns.id, kind: 'doc', title: 'Nouns' },
          ],
        },
        {
          id: jobs.id,
          name: 'Jobs',
          items: [
            { id: applications.id, kind: 'sheet', title: 'Applications' },
          ],
        },
        { id: expect.any(String) as string, name: 'Empty', items: [] },
      ],
    });
  });
});
