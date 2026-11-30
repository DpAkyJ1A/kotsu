import { eq } from 'drizzle-orm';
import { expect } from 'vitest';

import { createUser } from '@/server/auth/testing';
import type { Ctx } from '@/server/ctx/load-ctx';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { card } from '@/server/db/schema/cards';
import { item, shelf } from '@/server/db/schema/shelves';
import { dbTest as test } from '@/server/db/testing';

import { setCardStatus } from './set-card-status';

const NOW = new Date('2026-11-30T09:00:00Z');

async function signIn(db: Db, email: string) {
  return ctxOf(db, await createUser(db, email), NOW);
}

async function insertCard(ctx: Ctx) {
  const [spanish] = await ctx.db
    .insert(shelf)
    .values({
      userId: ctx.userId,
      name: 'Spanish',
      color: 'violet',
      position: 'a0',
    })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('The insert returned no shelf');
  const [kitchen] = await ctx.db
    .insert(item)
    .values({
      userId: ctx.userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Kitchen',
      position: 'a0',
    })
    .returning({ id: item.id });
  if (!kitchen) throw new Error('The insert returned no item');
  const [inserted] = await ctx.db
    .insert(card)
    .values({
      userId: ctx.userId,
      itemId: kitchen.id,
      blockId: crypto.randomUUID(),
      position: 0,
      front: 'la cocina',
      frontMarkdown: 'la cocina',
      back: 'the kitchen\n',
    })
    .returning({ id: card.id });
  if (!inserted) throw new Error('The insert returned no card');
  return inserted.id;
}

async function statusOf(ctx: Ctx, id: string) {
  const [found] = await ctx.db
    .select({ status: card.status })
    .from(card)
    .where(eq(card.id, id));
  return found?.status;
}

test('sets the status of a card', async ({ db }) => {
  const ada = await signIn(db, 'ada@example.com');
  const id = await insertCard(ada);

  await setCardStatus(ada, id, 'review');

  expect(await statusOf(ada, id)).toBe('review');
});

test("answers NOT_FOUND for someone else's card and leaves it as it was", async ({
  db,
}) => {
  const ada = await signIn(db, 'ada@example.com');
  const bob = await signIn(db, 'bob@example.com');
  const id = await insertCard(ada);

  await expect(setCardStatus(bob, id, 'got_it')).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
  expect(await statusOf(ada, id)).toBe('new');
});
