import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { dbTest as test } from '@/server/db/testing';

import { answerCard, finishSession, undoAnswer } from './commands';
import { startSession } from './start-session';
import { insertCards, insertDoc, insertShelf, NOW, signIn } from './testing';

async function sessionOnOneCard(ctx: Ctx) {
  const kitchen = await insertDoc(ctx, await insertShelf(ctx, 'Spanish'), 'K');
  const [cardId] = await insertCards(ctx, kitchen, ['new']);
  if (cardId === undefined) throw new Error('The insert returned no card');
  const { id } = await startSession(ctx, {
    sources: [{ itemId: kitchen, count: 1 }],
    mix: false,
    favourWeak: false,
  });
  return { sessionId: id, cardId };
}

async function statusOf(ctx: Ctx, cardId: string) {
  const [found] = await ctx.db
    .select({ status: card.status })
    .from(card)
    .where(eq(card.id, cardId));
  return found?.status;
}

async function answerOf(ctx: Ctx, sessionId: string) {
  const [found] = await ctx.db
    .select({
      result: practiceSessionCard.result,
      answeredAt: practiceSessionCard.answeredAt,
    })
    .from(practiceSessionCard)
    .where(eq(practiceSessionCard.sessionId, sessionId));
  return found;
}

async function finishedAtOf(ctx: Ctx, sessionId: string) {
  const [found] = await ctx.db
    .select({ finishedAt: practiceSession.finishedAt })
    .from(practiceSession)
    .where(eq(practiceSession.id, sessionId));
  return found?.finishedAt;
}

function aDayLater(ctx: Ctx): Ctx {
  return { ...ctx, now: new Date(ctx.now.getTime() + 24 * 60 * 60 * 1000) };
}

describe('answerCard', () => {
  test('Got it stores the answer and its time, and marks the card got it', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);

    await answerCard(ada, { sessionId, position: 0, result: 'got_it' });

    expect(await answerOf(ada, sessionId)).toEqual({
      result: 'got_it',
      answeredAt: NOW,
    });
    expect(await statusOf(ada, cardId)).toBe('got_it');
  });

  test('Review marks the card review', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);

    await answerCard(ada, { sessionId, position: 0, result: 'review' });

    expect(await statusOf(ada, cardId)).toBe('review');
  });

  test("Skip stores the answer and leaves the card's status as it was", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);

    await answerCard(ada, { sessionId, position: 0, result: 'skip' });

    expect((await answerOf(ada, sessionId))?.result).toBe('skip');
    expect(await statusOf(ada, cardId)).toBe('new');
  });

  test('answers NOT_FOUND for a card already answered, and keeps the first answer', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);
    await answerCard(ada, { sessionId, position: 0, result: 'got_it' });

    await expect(
      answerCard(ada, { sessionId, position: 0, result: 'review' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await statusOf(ada, cardId)).toBe('got_it');
  });

  test('answers NOT_FOUND for a position past the end of the deck', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId } = await sessionOnOneCard(ada);

    await expect(
      answerCard(ada, { sessionId, position: 1, result: 'got_it' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test('answers NOT_FOUND once the session is finished', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);
    await finishSession(ada, { id: sessionId });

    await expect(
      answerCard(ada, { sessionId, position: 0, result: 'got_it' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await statusOf(ada, cardId)).toBe('new');
  });
});

describe('undoAnswer', () => {
  test('clears the answer and gives the card its previous status back', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);
    await answerCard(ada, { sessionId, position: 0, result: 'got_it' });

    await undoAnswer(ada, { sessionId, position: 0, previousStatus: 'new' });

    expect(await answerOf(ada, sessionId)).toEqual({
      result: null,
      answeredAt: null,
    });
    expect(await statusOf(ada, cardId)).toBe('new');
  });

  test('lets the card be answered again', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);
    await answerCard(ada, { sessionId, position: 0, result: 'got_it' });
    await undoAnswer(ada, { sessionId, position: 0, previousStatus: 'new' });

    await answerCard(ada, { sessionId, position: 0, result: 'review' });

    expect(await statusOf(ada, cardId)).toBe('review');
  });

  test("undoing a Skip leaves the card's status alone", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);
    await answerCard(ada, { sessionId, position: 0, result: 'skip' });

    await undoAnswer(ada, { sessionId, position: 0, previousStatus: 'got_it' });

    expect(await answerOf(ada, sessionId)).toEqual({
      result: null,
      answeredAt: null,
    });
    expect(await statusOf(ada, cardId)).toBe('new');
  });

  test('answers NOT_FOUND for a card not answered yet', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId } = await sessionOnOneCard(ada);

    await expect(
      undoAnswer(ada, { sessionId, position: 0, previousStatus: 'review' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test('answers NOT_FOUND once the session is finished', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);
    await answerCard(ada, { sessionId, position: 0, result: 'got_it' });
    await finishSession(ada, { id: sessionId });

    await expect(
      undoAnswer(ada, { sessionId, position: 0, previousStatus: 'new' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await statusOf(ada, cardId)).toBe('got_it');
  });
});

describe('finishSession', () => {
  test('stores when the session finished', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId } = await sessionOnOneCard(ada);

    await finishSession(ada, { id: sessionId });

    expect(await finishedAtOf(ada, sessionId)).toEqual(NOW);
  });

  test('finishing again keeps the first time', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId } = await sessionOnOneCard(ada);
    await finishSession(ada, { id: sessionId });

    await finishSession(aDayLater(ada), { id: sessionId });

    expect(await finishedAtOf(ada, sessionId)).toEqual(NOW);
  });
});

describe("another user's session", () => {
  test("can't be answered, undone or finished: NOT_FOUND, and nothing changes", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const { sessionId, cardId } = await sessionOnOneCard(ada);

    await expect(
      answerCard(bob, { sessionId, position: 0, result: 'got_it' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await answerCard(ada, { sessionId, position: 0, result: 'review' });
    await expect(
      undoAnswer(bob, { sessionId, position: 0, previousStatus: 'got_it' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(finishSession(bob, { id: sessionId })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    expect(await statusOf(ada, cardId)).toBe('review');
    expect((await answerOf(ada, sessionId))?.result).toBe('review');
    expect(await finishedAtOf(ada, sessionId)).toBeNull();
  });
});
