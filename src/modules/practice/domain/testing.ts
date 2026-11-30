import 'server-only';

import type { CardStatus } from '@/lib/card-statuses';
import { createUser } from '@/server/auth/testing';
import type { Ctx } from '@/server/ctx/load-ctx';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { card } from '@/server/db/schema/cards';
import { item, shelf } from '@/server/db/schema/shelves';

export const NOW = new Date('2026-11-30T09:00:00Z');

export async function signIn(db: Db, email: string): Promise<Ctx> {
  return ctxOf(db, await createUser(db, email), NOW);
}

export async function insertShelf(ctx: Ctx, name: string, position = 'a0') {
  const [inserted] = await ctx.db
    .insert(shelf)
    .values({ userId: ctx.userId, name, color: 'violet', position })
    .returning({ id: shelf.id });
  if (!inserted) throw new Error('The insert returned no shelf');
  return inserted.id;
}

export async function insertDoc(
  ctx: Ctx,
  shelfId: string,
  title: string,
  position = 'a0',
) {
  const [inserted] = await ctx.db
    .insert(item)
    .values({ userId: ctx.userId, shelfId, kind: 'doc', title, position })
    .returning({ id: item.id });
  if (!inserted) throw new Error('The insert returned no doc');
  return inserted.id;
}

export async function insertCards(
  ctx: Ctx,
  itemId: string,
  statuses: CardStatus[],
  removedAt: Date | null = null,
) {
  const inserted = await ctx.db
    .insert(card)
    .values(
      statuses.map((status, position) => ({
        userId: ctx.userId,
        itemId,
        blockId: crypto.randomUUID(),
        position,
        front: `question ${String(position)}`,
        frontMarkdown: `question ${String(position)}`,
        back: `answer ${String(position)}\n`,
        status,
        removedAt,
      })),
    )
    .returning({ id: card.id });
  return inserted.map(({ id }) => id);
}
