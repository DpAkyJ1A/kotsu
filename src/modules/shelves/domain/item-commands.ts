import 'server-only';

import { and, eq, max, sql } from 'drizzle-orm';
import { generateKeyBetween } from 'fractional-indexing';

import { keyToMove } from '@/lib/order-key';
import type { Ctx } from '@/server/ctx/load-ctx';
import { item, shelf } from '@/server/db/schema/shelves';
import { AppError, command } from '@/server/domain';
import { lockUserWrites } from '@/server/lock-user-writes';
import { storageQuotaOf } from '@/server/storage-quota';

import {
  CreateItemInput,
  DeleteItemInput,
  type Item,
  MoveItemInput,
  RenameItemInput,
} from '../core/item';
import { fitsInQuota, ITEM_ROW_BYTES } from '../core/storage';
import { itemDto } from './dto';
import { usedBytes } from './storage';

export const createItem = command.tx(
  CreateItemInput,
  async (ctx, { id, shelfId, kind, title }): Promise<Item> => {
    await lockUserWrites(ctx);
    const { last, used } = await placeOn(ctx, shelfId);
    if (!fitsInQuota(used + ITEM_ROW_BYTES, storageQuotaOf(ctx.settings))) {
      throw new AppError('STORAGE_FULL');
    }
    const [created] = await ctx.db
      .insert(item)
      .values({
        id,
        userId: ctx.userId,
        shelfId,
        kind,
        title,
        position: generateKeyBetween(last, null),
      })
      .returning(itemDto);
    if (!created) throw new Error('The insert returned no item');
    return created;
  },
);

export const renameItem = command(
  RenameItemInput,
  async (ctx, { id, title }): Promise<Item> => {
    const [renamed] = await ctx.db
      .update(item)
      .set({ title })
      .where(ownItem(ctx, id))
      .returning(itemDto);
    if (!renamed) throw new AppError('NOT_FOUND');
    return renamed;
  },
);

export const moveItem = command(
  MoveItemInput,
  async (ctx, { id, shelfId, after }) => {
    const position = keyToMove(await itemsOn(ctx, shelfId), { id, after });
    if (position === undefined) throw new AppError('NOT_FOUND');
    const [moved] = await ctx.db
      .update(item)
      .set({ shelfId, position })
      .where(ownItem(ctx, id))
      .returning({ id: item.id });
    if (!moved) throw new AppError('NOT_FOUND');
  },
);

export const deleteItem = command(DeleteItemInput, async (ctx, { id }) => {
  const [deleted] = await ctx.db
    .delete(item)
    .where(ownItem(ctx, id))
    .returning({ id: item.id });
  if (!deleted) throw new AppError('NOT_FOUND');
});

function ownItem(ctx: Ctx, id: string) {
  return and(eq(item.userId, ctx.userId), eq(item.id, id));
}

function ownShelf(ctx: Ctx, id: string) {
  return and(eq(shelf.userId, ctx.userId), eq(shelf.id, id));
}

async function placeOn(ctx: Ctx, shelfId: string) {
  const [found] = await ctx.db
    .select({
      last: max(item.position),
      used: sql`(${usedBytes(ctx)})`.mapWith(Number),
    })
    .from(shelf)
    .leftJoin(item, eq(item.shelfId, shelf.id))
    .where(ownShelf(ctx, shelfId))
    .groupBy(shelf.id);
  if (!found) throw new AppError('NOT_FOUND');
  return found;
}

async function itemsOn(ctx: Ctx, shelfId: string) {
  const rows = await ctx.db
    .select({ id: item.id, position: item.position })
    .from(shelf)
    .leftJoin(item, eq(item.shelfId, shelf.id))
    .where(ownShelf(ctx, shelfId))
    .orderBy(item.position, item.id);
  if (rows.length === 0) throw new AppError('NOT_FOUND');
  return rows.flatMap(({ id, position }) =>
    id === null || position === null ? [] : [{ id, position }],
  );
}
