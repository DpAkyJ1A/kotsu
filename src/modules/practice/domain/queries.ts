import 'server-only';

import { count, eq, min, type SQL, sql } from 'drizzle-orm';

import { liveCards } from '@/modules/cards/api';
import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import {
  practicePreset,
  practicePresetSource,
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';
import { AppError, query } from '@/server/domain';

import { presetsFrom } from '../core/preset';
import {
  GetSessionInput,
  GetSummaryInput,
  type Session,
} from '../core/session';
import { setsByShelf, type Setup } from '../core/setup';
import { type Summary, summaryOf } from '../core/summary';
import { ownDeck, ownSession } from './own';

export async function getSetup(ctx: Ctx): Promise<Setup> {
  const [docs, presets] = await Promise.all([docSets(ctx), presetRows(ctx)]);
  return { shelves: setsByShelf(docs), presets: presetsFrom(presets) };
}

function docSets(ctx: Ctx) {
  return ctx.db
    .select({
      shelfId: shelf.id,
      shelfName: shelf.name,
      shelfColor: shelf.color,
      id: item.id,
      title: item.title,
      counts: {
        cards: count(),
        review: countWhere(eq(card.status, 'review')),
        new: countWhere(eq(card.status, 'new')),
      },
    })
    .from(card)
    .innerJoin(item, eq(item.id, card.itemId))
    .innerJoin(shelf, eq(shelf.id, item.shelfId))
    .where(liveCards(ctx))
    .groupBy(shelf.id, item.id)
    .orderBy(shelf.position, shelf.id, item.position, item.id);
}

function presetRows(ctx: Ctx) {
  return ctx.db
    .select({
      id: practicePreset.id,
      name: practicePreset.name,
      mix: practicePreset.mix,
      favourWeak: practicePreset.favourWeak,
      source: {
        itemId: practicePresetSource.itemId,
        shelfId: practicePresetSource.shelfId,
        count: practicePresetSource.count,
      },
    })
    .from(practicePreset)
    .leftJoin(
      practicePresetSource,
      eq(practicePresetSource.presetId, practicePreset.id),
    )
    .where(eq(practicePreset.userId, ctx.userId))
    .orderBy(
      practicePreset.position,
      practicePreset.id,
      practicePresetSource.position,
    );
}

export const getSession = query(
  GetSessionInput,
  async (ctx, { id }): Promise<Session> => {
    const [[session], cards] = await Promise.all([
      ctx.db
        .select({
          finishedAt: practiceSession.finishedAt,
          presetName: practicePreset.name,
        })
        .from(practiceSession)
        .leftJoin(
          practicePreset,
          eq(practicePreset.id, practiceSession.presetId),
        )
        .where(ownSession(ctx, id)),
      ctx.db
        .select({
          position: practiceSessionCard.position,
          front: card.front,
          frontMarkdown: card.frontMarkdown,
          back: card.back,
          status: card.status,
          result: practiceSessionCard.result,
          shelf: shelf.name,
          color: shelf.color,
          doc: item.title,
        })
        .from(practiceSessionCard)
        .innerJoin(card, eq(card.id, practiceSessionCard.cardId))
        .innerJoin(item, eq(item.id, card.itemId))
        .innerJoin(shelf, eq(shelf.id, item.shelfId))
        .where(ownDeck(ctx, id))
        .orderBy(practiceSessionCard.position),
    ]);
    if (!session) throw new AppError('NOT_FOUND');
    return {
      id,
      presetName: session.presetName,
      finished: session.finishedAt !== null,
      cards,
    };
  },
);

export const getSummary = query(
  GetSummaryInput,
  async (ctx, { id }): Promise<Summary> => {
    const [[session], sets] = await Promise.all([
      ctx.db
        .select({ id: practiceSession.id })
        .from(practiceSession)
        .where(ownSession(ctx, id)),
      ctx.db
        .select({
          itemId: item.id,
          shelf: shelf.name,
          doc: item.title,
          counts: {
            gotIt: countWhere(eq(practiceSessionCard.result, 'got_it')),
            review: countWhere(eq(practiceSessionCard.result, 'review')),
            skipped: countWhere(eq(practiceSessionCard.result, 'skip')),
          },
        })
        .from(practiceSessionCard)
        .innerJoin(card, eq(card.id, practiceSessionCard.cardId))
        .innerJoin(item, eq(item.id, card.itemId))
        .innerJoin(shelf, eq(shelf.id, item.shelfId))
        .where(ownDeck(ctx, id))
        .groupBy(item.id, shelf.id)
        .orderBy(min(practiceSessionCard.position)),
    ]);
    if (!session) throw new AppError('NOT_FOUND');
    return summaryOf(sets);
  },
);

function countWhere(condition: SQL) {
  return sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
}
