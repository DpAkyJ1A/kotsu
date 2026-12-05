import 'server-only';

import { and, eq } from 'drizzle-orm';
import { generateKeyBetween } from 'fractional-indexing';

import { keyToMove } from '@/lib/order-key';
import type { Ctx } from '@/server/ctx/load-ctx';
import { shelf } from '@/server/db/schema/shelves';
import { AppError, command } from '@/server/domain';
import { lockUserWrites } from '@/server/lock-user-writes';

import { leastUsedColor } from '../core/least-used-color';
import {
  CreateShelfInput,
  DeleteShelfInput,
  MoveShelfInput,
  type Shelf,
  UpdateShelfInput,
} from '../core/shelf';
import { shelfDto } from './dto';

export const createShelf = command.tx(
  CreateShelfInput,
  async (ctx, { id, name, color }): Promise<Shelf> => {
    await lockUserWrites(ctx);
    const shelves = await ctx.db
      .select({ color: shelf.color, position: shelf.position })
      .from(shelf)
      .where(eq(shelf.userId, ctx.userId))
      .orderBy(shelf.position);
    const [created] = await ctx.db
      .insert(shelf)
      .values({
        id,
        userId: ctx.userId,
        name,
        color: color ?? leastUsedColor(shelves.map((other) => other.color)),
        position: generateKeyBetween(shelves.at(-1)?.position, null),
      })
      .returning(shelfDto);
    if (!created) throw new Error('The insert returned no shelf');
    return created;
  },
);

export const updateShelf = command(
  UpdateShelfInput,
  async (ctx, { id, ...patch }): Promise<Shelf> => {
    const [updated] = await ctx.db
      .update(shelf)
      .set(patch)
      .where(ownShelf(ctx, id))
      .returning(shelfDto);
    if (!updated) throw new AppError('NOT_FOUND');
    return updated;
  },
);

export const moveShelf = command(MoveShelfInput, async (ctx, { id, after }) => {
  const shelves = await ctx.db
    .select({ id: shelf.id, position: shelf.position })
    .from(shelf)
    .where(eq(shelf.userId, ctx.userId))
    .orderBy(shelf.position, shelf.id);
  const position = keyToMove(shelves, { id, after });
  if (position === undefined) throw new AppError('NOT_FOUND');
  const [moved] = await ctx.db
    .update(shelf)
    .set({ position })
    .where(ownShelf(ctx, id))
    .returning({ id: shelf.id });
  if (!moved) throw new AppError('NOT_FOUND');
});

export const deleteShelf = command(DeleteShelfInput, async (ctx, { id }) => {
  const [deleted] = await ctx.db
    .delete(shelf)
    .where(ownShelf(ctx, id))
    .returning({ id: shelf.id });
  if (!deleted) throw new AppError('NOT_FOUND');
});

function ownShelf(ctx: Ctx, id: string) {
  return and(eq(shelf.userId, ctx.userId), eq(shelf.id, id));
}
