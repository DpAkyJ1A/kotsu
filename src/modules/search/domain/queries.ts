import 'server-only';

import { and, eq, or, type SQL, sql } from 'drizzle-orm';

import { liveCards } from '@/modules/cards/api';
import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import { item, shelf } from '@/server/db/schema/shelves';
import { query } from '@/server/domain';

import {
  LIMITS,
  NO_RESULTS,
  SearchInput,
  type SearchResults,
} from '../core/search';
import { snippetParts } from '../core/snippet';
import { byRelevance, textHeadline, titleNear, wordPrefixes } from './match';

export const search = query(
  SearchInput,
  async (ctx, { q }): Promise<SearchResults> => {
    if (!q) return NO_RESULTS;
    const words = wordPrefixes(q);
    const [shelves, items, cards] = await Promise.all([
      findShelves(ctx, q, words),
      findItems(ctx, q, words),
      findCards(ctx, words),
    ]);
    return {
      shelves,
      items: items.map(({ headline, ...found }) => ({
        ...found,
        snippet: headline === null ? null : snippetParts(headline),
      })),
      cards,
    };
  },
);

function findShelves(ctx: Ctx, q: string, words: SQL) {
  const name = sql`to_tsvector('simple', ${shelf.name})`;
  return ctx.db
    .select({ id: shelf.id, name: shelf.name, color: shelf.color })
    .from(shelf)
    .where(
      and(
        eq(shelf.userId, ctx.userId),
        or(sql`${name} @@ ${words}`, titleNear(q, shelf.name)),
      ),
    )
    .orderBy(...byRelevance(words, name, q, shelf.name), shelf.position)
    .limit(LIMITS.shelves);
}

function findItems(ctx: Ctx, q: string, words: SQL) {
  return ctx.db
    .select({
      id: item.id,
      kind: item.kind,
      title: item.title,
      shelfName: shelf.name,
      headline: textHeadline(words, item.search, item.plainText),
    })
    .from(item)
    .innerJoin(shelf, eq(shelf.id, item.shelfId))
    .where(
      and(
        eq(item.userId, ctx.userId),
        or(sql`${item.search} @@ ${words}`, titleNear(q, item.title)),
      ),
    )
    .orderBy(...byRelevance(words, item.search, q, item.title), item.id)
    .limit(LIMITS.items);
}

function findCards(ctx: Ctx, words: SQL) {
  return ctx.db
    .select({
      id: card.id,
      itemId: card.itemId,
      blockId: card.blockId,
      front: card.front,
      docTitle: item.title,
    })
    .from(card)
    .innerJoin(item, eq(item.id, card.itemId))
    .where(and(liveCards(ctx), sql`${card.search} @@ ${words}`))
    .orderBy(
      sql`ts_rank(${card.search}, ${words}) desc`,
      item.title,
      card.position,
    )
    .limit(LIMITS.cards);
}
