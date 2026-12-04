import { describe, expect } from 'vitest';

import type { CardStatus } from '@/lib/card-statuses';
import { createUser } from '@/server/auth/testing';
import type { Ctx } from '@/server/ctx/load-ctx';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { card } from '@/server/db/schema/cards';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';
import { dbTest as test } from '@/server/db/testing';
import { callTool, connectAs } from '@/server/mcp/testing';

import { CARDS_PER_PAGE } from '../core/card-list';
import { listCardsTool } from './mcp-tools';

const NOW = new Date('2026-12-04T09:00:00Z');
const YESTERDAY = new Date('2026-12-03T20:15:00Z');
const LAST_WEEK = new Date('2026-11-27T08:00:00Z');

async function signIn(db: Db, email: string) {
  return ctxOf(db, await createUser(db, email), NOW);
}

async function insertShelf(ctx: Ctx, name: string, position: string) {
  const [inserted] = await ctx.db
    .insert(shelf)
    .values({ userId: ctx.userId, name, color: 'teal', position })
    .returning({ id: shelf.id });
  if (!inserted) throw new Error('The insert returned no shelf');
  return inserted.id;
}

async function insertDoc(ctx: Ctx, shelfId: string, position: string) {
  const [inserted] = await ctx.db
    .insert(item)
    .values({
      userId: ctx.userId,
      shelfId,
      kind: 'doc',
      title: 'Words',
      position,
    })
    .returning({ id: item.id });
  if (!inserted) throw new Error('The insert returned no doc');
  return inserted.id;
}

type CardRow = {
  front: string;
  status?: CardStatus;
  removedAt?: Date;
};

async function insertCards(ctx: Ctx, itemId: string, cards: CardRow[]) {
  const inserted = await ctx.db
    .insert(card)
    .values(
      cards.map(({ front, status = 'new', removedAt = null }, position) => ({
        userId: ctx.userId,
        itemId,
        blockId: crypto.randomUUID(),
        position,
        front,
        frontMarkdown: front,
        back: `${front} means…\n`,
        status,
        removedAt,
      })),
    )
    .returning({ id: card.id });
  return inserted.map(({ id }) => id);
}

async function answer(ctx: Ctx, answers: { cardId: string; at: Date }[]) {
  for (const { cardId, at } of answers) {
    const [session] = await ctx.db
      .insert(practiceSession)
      .values({ userId: ctx.userId })
      .returning({ id: practiceSession.id });
    if (!session) throw new Error('The insert returned no session');
    await ctx.db.insert(practiceSessionCard).values({
      sessionId: session.id,
      position: 0,
      userId: ctx.userId,
      cardId,
      result: 'got_it',
      answeredAt: at,
    });
  }
}

async function listCards(ctx: Ctx, args: Record<string, unknown> = {}) {
  const client = await connectAs(ctx, [listCardsTool]);
  return callTool(client, 'list_cards', args);
}

const fronts = ({ text }: { text: string }) =>
  (JSON.parse(text) as { cards: { front: string }[] }).cards.map(
    ({ front }) => front,
  );

describe('list_cards', () => {
  test('lists live cards as they stand on the shelves, with status and when each was last answered', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const spanish = await insertShelf(ada, 'Spanish', 'a0');
    const verbs = await insertDoc(ada, spanish, 'a1');
    const nouns = await insertDoc(ada, spanish, 'a0');
    const [house] = await insertCards(ada, nouns, [
      { front: 'la casa', status: 'review' },
      { front: 'el gato', removedAt: YESTERDAY },
    ]);
    const [ser] = await insertCards(ada, verbs, [{ front: 'ser' }]);
    if (!house || !ser) throw new Error('No cards');
    await answer(ada, [
      { cardId: house, at: LAST_WEEK },
      { cardId: house, at: YESTERDAY },
    ]);
    const bob = await signIn(db, 'bob@example.com');
    await insertCards(
      bob,
      await insertDoc(bob, await insertShelf(bob, 'Mine', 'a0'), 'a0'),
      [{ front: 'el perro' }],
    );

    const listed = await listCards(ada);

    expect(listed.isError).toBe(false);
    expect(JSON.parse(listed.text)).toEqual({
      total: 2,
      nextOffset: null,
      cards: [
        {
          id: house,
          itemId: nouns,
          front: 'la casa',
          back: 'la casa means…\n',
          status: 'review',
          lastSeen: YESTERDAY.toISOString(),
        },
        {
          id: ser,
          itemId: verbs,
          front: 'ser',
          back: 'ser means…\n',
          status: 'new',
          lastSeen: null,
        },
      ],
    });
  });

  test("narrows the list to a shelf, a doc or a status, and another user's shelf to nothing", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const spanish = await insertShelf(ada, 'Spanish', 'a0');
    const nouns = await insertDoc(ada, spanish, 'a0');
    const verbs = await insertDoc(ada, spanish, 'a1');
    const jobs = await insertShelf(ada, 'Jobs', 'a1');
    await insertCards(ada, nouns, [
      { front: 'la casa', status: 'got_it' },
      { front: 'el gato', status: 'review' },
    ]);
    await insertCards(ada, verbs, [{ front: 'ser', status: 'review' }]);
    await insertCards(ada, await insertDoc(ada, jobs, 'a0'), [
      { front: 'Tell me about yourself', status: 'review' },
    ]);

    expect(fronts(await listCards(ada, { shelfId: spanish }))).toEqual([
      'la casa',
      'el gato',
      'ser',
    ]);
    expect(fronts(await listCards(ada, { itemId: verbs }))).toEqual(['ser']);
    expect(
      fronts(await listCards(ada, { shelfId: spanish, status: 'review' })),
    ).toEqual(['el gato', 'ser']);

    const bob = await signIn(db, 'bob@example.com');
    expect(
      JSON.parse((await listCards(bob, { shelfId: spanish })).text),
    ).toEqual({
      total: 0,
      nextOffset: null,
      cards: [],
    });
  });

  test(`gives ${String(CARDS_PER_PAGE)} cards at a time, with the total and the offset of the next page`, async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const doc = await insertDoc(
      ada,
      await insertShelf(ada, 'Spanish', 'a0'),
      'a0',
    );
    await insertCards(
      ada,
      doc,
      Array.from({ length: CARDS_PER_PAGE + 1 }, (_, index) => ({
        front: `word ${String(index)}`,
      })),
    );

    const first = JSON.parse((await listCards(ada)).text) as {
      total: number;
      nextOffset: number;
      cards: unknown[];
    };
    const last = await listCards(ada, { offset: first.nextOffset });

    expect(first).toMatchObject({
      total: CARDS_PER_PAGE + 1,
      nextOffset: CARDS_PER_PAGE,
    });
    expect(first.cards).toHaveLength(CARDS_PER_PAGE);
    expect(JSON.parse(last.text)).toMatchObject({
      total: CARDS_PER_PAGE + 1,
      nextOffset: null,
    });
    expect(fronts(last)).toEqual([`word ${String(CARDS_PER_PAGE)}`]);
  });

  test('an id that is not one is refused as a tool error that names the argument', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');

    expect(await listCards(ada, { itemId: 'nouns' })).toEqual({
      isError: true,
      text: expect.stringContaining('itemId: Invalid UUID') as string,
    });
  });
});
