import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import { createShelf } from '@/modules/shelves/api';
import { createUser } from '@/server/auth/testing';
import type { Ctx } from '@/server/ctx/load-ctx';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { item } from '@/server/db/schema/shelves';
import { dbTest as test } from '@/server/db/testing';

import { getDoc, getDocAnchor, getDocAnchors } from './queries';

const NOW = new Date('2026-11-21T09:00:00Z');
const MISSING_ID = '019a9c3e-0000-7000-8000-000000000000';
const SAVED_BODY = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      attrs: { blockId: '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01' },
      content: [{ type: 'text', text: 'Hablo, hablas, habla' }],
    },
  ],
};

async function signIn(db: Db, email: string) {
  return ctxOf(db, await createUser(db, email), NOW);
}

async function insertItem(ctx: Ctx, kind: 'doc' | 'sheet' = 'doc') {
  const shelf = await createShelf(ctx, { name: 'Spanish' });
  const [inserted] = await ctx.db
    .insert(item)
    .values({
      userId: ctx.userId,
      shelfId: shelf.id,
      kind,
      title: 'Verbs',
      position: 'a0',
    })
    .returning({ id: item.id });
  if (!inserted) throw new Error('The insert returned no item');
  return inserted.id;
}

describe('getDoc', () => {
  test('gives a new doc as an empty body at version 1, taking no room', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const id = await insertItem(ada);

    expect(await getDoc(ada, { id })).toEqual({
      id,
      content: null,
      version: 1,
      sizeBytes: 0,
      cardStatuses: {},
    });
  });

  test('gives a saved doc its body, version and size as they were saved', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const id = await insertItem(ada);
    await db
      .update(item)
      .set({ content: SAVED_BODY, version: 3, sizeBytes: 2048 })
      .where(eq(item.id, id));

    expect(await getDoc(ada, { id })).toEqual({
      id,
      content: SAVED_BODY,
      version: 3,
      sizeBytes: 2048,
      cardStatuses: {},
    });
  });

  test("answers NOT_FOUND for another user's doc, a missing one and a sheet", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const adasDoc = await insertItem(ada);
    const adasSheet = await insertItem(ada, 'sheet');

    for (const [ctx, id] of [
      [bea, adasDoc],
      [ada, MISSING_ID],
      [ada, adasSheet],
    ] as const) {
      await expect(getDoc(ctx, { id })).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    }
  });

  test('answers VALIDATION for an id that is not a uuid', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');

    await expect(getDoc(ada, { id: 'verbs' })).rejects.toMatchObject({
      code: 'VALIDATION',
    });
  });
});

describe('getDocAnchors and getDocAnchor', () => {
  const HEADING = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';
  const LINE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
  const BODY = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2, blockId: HEADING },
        content: [{ type: 'text', text: 'Presente' }],
      },
      ...SAVED_BODY.content,
    ],
  };

  test('give the headings and cards of a saved doc, and any block of it by id', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const id = await insertItem(ada);
    await db.update(item).set({ content: BODY }).where(eq(item.id, id));

    expect(await getDocAnchors(ada, { id })).toEqual([
      { blockId: HEADING, kind: 'heading', level: 2, text: 'Presente' },
    ]);
    expect(await getDocAnchor(ada, { id, blockId: LINE })).toEqual({
      blockId: LINE,
      kind: 'text',
      level: null,
      text: 'Hablo, hablas, habla',
    });
  });

  test('give nothing for a doc never saved or a block it no longer has', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const id = await insertItem(ada);

    expect(await getDocAnchors(ada, { id })).toEqual([]);
    expect(await getDocAnchor(ada, { id, blockId: LINE })).toBeNull();
  });

  test("answer NOT_FOUND for another user's doc and VALIDATION for a block id that is not a uuid", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const id = await insertItem(ada);

    await expect(getDocAnchors(bea, { id })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(
      getDocAnchor(bea, { id, blockId: LINE }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      getDocAnchor(ada, { id, blockId: 'presente' }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
  });
});
