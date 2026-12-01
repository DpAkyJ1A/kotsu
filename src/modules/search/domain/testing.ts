import 'server-only';

import { createUser } from '@/server/auth/testing';
import type { Ctx } from '@/server/ctx/load-ctx';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { card } from '@/server/db/schema/cards';
import { item, shelf } from '@/server/db/schema/shelves';

const NOW = new Date('2026-12-01T09:00:00Z');

export async function signIn(db: Db, email: string): Promise<Ctx> {
  return ctxOf(db, await createUser(db, email), NOW);
}

export async function insertShelf(ctx: Ctx, name: string, position = 'a0') {
  const [inserted] = await ctx.db
    .insert(shelf)
    .values({ userId: ctx.userId, name, color: 'teal', position })
    .returning({ id: shelf.id });
  if (!inserted) throw new Error('The insert returned no shelf');
  return inserted.id;
}

export async function insertDoc(
  ctx: Ctx,
  shelfId: string,
  title: string,
  plainText = '',
) {
  const [inserted] = await ctx.db
    .insert(item)
    .values({
      userId: ctx.userId,
      shelfId,
      kind: 'doc',
      title,
      plainText,
      position: 'a0',
    })
    .returning({ id: item.id });
  if (!inserted) throw new Error('The insert returned no doc');
  return inserted.id;
}

export async function insertCard(
  ctx: Ctx,
  itemId: string,
  front: string,
  back: string,
  removedAt: Date | null = null,
) {
  const [inserted] = await ctx.db
    .insert(card)
    .values({
      userId: ctx.userId,
      itemId,
      blockId: crypto.randomUUID(),
      position: 0,
      front,
      frontMarkdown: front,
      back,
      removedAt,
    })
    .returning({ id: card.id, blockId: card.blockId });
  if (!inserted) throw new Error('The insert returned no card');
  return inserted;
}
