import 'server-only';

import { and, eq, inArray, or } from 'drizzle-orm';

import { liveCards } from '@/modules/cards/api';
import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import {
  practicePreset,
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { item } from '@/server/db/schema/shelves';
import { AppError, command } from '@/server/domain';

import { draw } from '../core/draw';
import { StartSessionInput } from '../core/session';
import { MAX_CARDS_PER_SET, setsToDraw, type Source } from '../core/source';
import { seenRecently } from './seen-recently';

export const startSession = command.tx(
  StartSessionInput,
  async (ctx, { id, sources, mix, favourWeak, presetId }) => {
    if (sources.some(({ count }) => count > MAX_CARDS_PER_SET)) {
      throw new AppError('LIMIT');
    }
    if (presetId !== undefined) await ensurePreset(ctx, presetId);
    const cards = await cardsOf(ctx, sources);
    const seen = await seenRecently(ctx);
    const deck = draw(
      setsToDraw(sources, cards),
      { mix, favourWeak, seen },
      Math.random,
    );
    if (deck.length === 0) throw new AppError('NOT_FOUND');

    const [session] = await ctx.db
      .insert(practiceSession)
      .values({ id, userId: ctx.userId, presetId })
      .returning({ id: practiceSession.id });
    if (!session) throw new Error('The insert returned no session');
    await ctx.db.insert(practiceSessionCard).values(
      deck.map((cardId, position) => ({
        sessionId: session.id,
        position,
        userId: ctx.userId,
        cardId,
      })),
    );
    return session;
  },
);

async function ensurePreset(ctx: Ctx, id: string) {
  const [preset] = await ctx.db
    .select({ id: practicePreset.id })
    .from(practicePreset)
    .where(
      and(eq(practicePreset.id, id), eq(practicePreset.userId, ctx.userId)),
    );
  if (!preset) throw new AppError('NOT_FOUND');
}

function cardsOf(ctx: Ctx, sources: Source[]) {
  const itemIds = sources.flatMap((source) =>
    'itemId' in source ? [source.itemId] : [],
  );
  const shelfIds = sources.flatMap((source) =>
    'shelfId' in source ? [source.shelfId] : [],
  );
  return ctx.db
    .select({
      id: card.id,
      status: card.status,
      itemId: card.itemId,
      shelfId: item.shelfId,
    })
    .from(card)
    .innerJoin(item, eq(item.id, card.itemId))
    .where(
      and(
        liveCards(ctx),
        or(inArray(card.itemId, itemIds), inArray(item.shelfId, shelfIds)),
      ),
    );
}
