import 'server-only';

import { and, count, eq, sql } from 'drizzle-orm';
import type { z } from 'zod';

import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import { practiceSessionCard } from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';
import { query } from '@/server/domain';

import {
  type CardList,
  CARDS_PER_PAGE,
  ListCardsInput,
  nextOffsetAfter,
} from '../core/card-list';
import { liveCards } from './live-cards';

type CardFilter = Omit<z.output<typeof ListCardsInput>, 'offset'>;

export const listCards = query(
  ListCardsInput,
  async (ctx, { offset, ...filter }): Promise<CardList> => {
    const [cards, [counted]] = await Promise.all([
      cardsOnPage(ctx, filter, offset),
      ctx.db
        .select({ total: count() })
        .from(card)
        .innerJoin(item, eq(item.id, card.itemId))
        .where(matching(ctx, filter)),
    ]);
    const total = counted?.total ?? 0;
    return {
      total,
      nextOffset: nextOffsetAfter(offset, cards.length, total),
      cards,
    };
  },
);

function cardsOnPage(ctx: Ctx, filter: CardFilter, offset: number) {
  return ctx.db
    .select({
      id: card.id,
      itemId: card.itemId,
      front: card.front,
      back: card.back,
      status: card.status,
      lastSeen: lastAnswered(),
    })
    .from(card)
    .innerJoin(item, eq(item.id, card.itemId))
    .innerJoin(shelf, eq(shelf.id, item.shelfId))
    .where(matching(ctx, filter))
    .orderBy(
      shelf.position,
      shelf.id,
      item.position,
      item.id,
      card.position,
      card.id,
    )
    .limit(CARDS_PER_PAGE)
    .offset(offset);
}

function matching(ctx: Ctx, { shelfId, itemId, status }: CardFilter) {
  return and(
    liveCards(ctx),
    shelfId ? eq(item.shelfId, shelfId) : undefined,
    itemId ? eq(card.itemId, itemId) : undefined,
    status ? eq(card.status, status) : undefined,
  );
}

function lastAnswered() {
  return sql<Date | null>`(
    select max(${practiceSessionCard.answeredAt})
    from ${practiceSessionCard}
    where ${practiceSessionCard.cardId} = ${card.id}
  )`.mapWith(practiceSessionCard.answeredAt);
}
