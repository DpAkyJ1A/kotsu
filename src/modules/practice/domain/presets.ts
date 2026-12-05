import 'server-only';

import { and, eq, inArray, max } from 'drizzle-orm';
import { generateKeyBetween } from 'fractional-indexing';

import { keyToMove } from '@/lib/order-key';
import type { Ctx } from '@/server/ctx/load-ctx';
import {
  practicePreset,
  practicePresetSource,
  practiceSession,
} from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';
import { AppError, command } from '@/server/domain';
import { lockUserWrites } from '@/server/lock-user-writes';

import {
  DeletePresetInput,
  MovePresetInput,
  RenamePresetInput,
  SavePresetInput,
} from '../core/preset';
import { MAX_CARDS_PER_SET, type Source } from '../core/source';

export const savePreset = command.tx(
  SavePresetInput,
  async (ctx, { id, name, sources, mix, favourWeak }) => {
    if (sources.some(({ count }) => count > MAX_CARDS_PER_SET)) {
      throw new AppError('LIMIT');
    }
    if (!(await ownsSets(ctx, sources))) throw new AppError('NOT_FOUND');
    await lockUserWrites(ctx);

    const [saved] = await ctx.db
      .insert(practicePreset)
      .values({
        id,
        userId: ctx.userId,
        name,
        mix,
        favourWeak,
        position: generateKeyBetween(await lastPosition(ctx), null),
      })
      .onConflictDoUpdate({
        target: practicePreset.id,
        set: { name, mix, favourWeak },
        setWhere: eq(practicePreset.userId, ctx.userId),
      })
      .returning({ id: practicePreset.id });
    if (!saved) throw new AppError('NOT_FOUND');

    await ctx.db
      .delete(practicePresetSource)
      .where(eq(practicePresetSource.presetId, saved.id));
    await ctx.db.insert(practicePresetSource).values(
      sources.map((source, position) => ({
        presetId: saved.id,
        position,
        userId: ctx.userId,
        itemId: 'itemId' in source ? source.itemId : null,
        shelfId: 'shelfId' in source ? source.shelfId : null,
        count: source.count,
      })),
    );
    return saved;
  },
);

export const renamePreset = command(
  RenamePresetInput,
  async (ctx, { id, name }) => {
    const [renamed] = await ctx.db
      .update(practicePreset)
      .set({ name })
      .where(ownPreset(ctx, id))
      .returning({ id: practicePreset.id });
    if (!renamed) throw new AppError('NOT_FOUND');
  },
);

export const movePreset = command(
  MovePresetInput,
  async (ctx, { id, after }) => {
    const presets = await ctx.db
      .select({ id: practicePreset.id, position: practicePreset.position })
      .from(practicePreset)
      .where(eq(practicePreset.userId, ctx.userId))
      .orderBy(practicePreset.position, practicePreset.id);
    const position = keyToMove(presets, { id, after });
    if (position === undefined) throw new AppError('NOT_FOUND');
    const [moved] = await ctx.db
      .update(practicePreset)
      .set({ position })
      .where(ownPreset(ctx, id))
      .returning({ id: practicePreset.id });
    if (!moved) throw new AppError('NOT_FOUND');
  },
);

export const deletePreset = command.tx(
  DeletePresetInput,
  async (ctx, { id }) => {
    await ctx.db
      .update(practiceSession)
      .set({ presetId: null })
      .where(
        and(
          eq(practiceSession.presetId, id),
          eq(practiceSession.userId, ctx.userId),
        ),
      );
    const [deleted] = await ctx.db
      .delete(practicePreset)
      .where(ownPreset(ctx, id))
      .returning({ id: practicePreset.id });
    if (!deleted) throw new AppError('NOT_FOUND');
  },
);

function ownPreset(ctx: Ctx, id: string) {
  return and(eq(practicePreset.id, id), eq(practicePreset.userId, ctx.userId));
}

async function lastPosition(ctx: Ctx) {
  const [found] = await ctx.db
    .select({ last: max(practicePreset.position) })
    .from(practicePreset)
    .where(eq(practicePreset.userId, ctx.userId));
  return found?.last ?? null;
}

async function ownsSets(ctx: Ctx, sources: readonly Source[]) {
  const itemIds = new Set(
    sources.flatMap((source) => ('itemId' in source ? [source.itemId] : [])),
  );
  const shelfIds = new Set(
    sources.flatMap((source) => ('shelfId' in source ? [source.shelfId] : [])),
  );
  const items = await ctx.db
    .select({ id: item.id })
    .from(item)
    .where(
      and(
        eq(item.userId, ctx.userId),
        eq(item.kind, 'doc'),
        inArray(item.id, [...itemIds]),
      ),
    );
  const shelves = await ctx.db
    .select({ id: shelf.id })
    .from(shelf)
    .where(and(eq(shelf.userId, ctx.userId), inArray(shelf.id, [...shelfIds])));
  return items.length === itemIds.size && shelves.length === shelfIds.size;
}
