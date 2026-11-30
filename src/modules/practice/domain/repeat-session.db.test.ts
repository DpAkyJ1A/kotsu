import { eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { describe, expect } from 'vitest';

import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { dbTest as test } from '@/server/db/testing';

import { answerCard } from './commands';
import { savePreset } from './presets';
import { repeatSession } from './repeat-session';
import { startSession } from './start-session';
import { insertCards, insertDoc, insertShelf, NOW, signIn } from './testing';

const PLAIN = { mix: false, favourWeak: false };

async function answeredSession(
  ctx: Ctx,
  results: ('got_it' | 'review' | 'skip')[],
) {
  const kitchen = await insertDoc(ctx, await insertShelf(ctx, 'Spanish'), 'K');
  await insertCards(
    ctx,
    kitchen,
    results.map(() => 'new'),
  );
  const sources = [{ itemId: kitchen, count: results.length }];
  const preset = await savePreset(ctx, {
    name: 'Daily mix',
    sources,
    ...PLAIN,
  });
  const { id } = await startSession(ctx, {
    sources,
    ...PLAIN,
    presetId: preset.id,
  });
  const deck = await deckOf(ctx, id);
  for (const [position, result] of results.entries()) {
    await answerCard(ctx, { sessionId: id, position, result });
  }
  const reviewed = deck.filter((_, position) => results[position] === 'review');
  return { sessionId: id, presetId: preset.id, reviewed };
}

function deckOf(ctx: Ctx, sessionId: string) {
  return ctx.db
    .select({ cardId: practiceSessionCard.cardId })
    .from(practiceSessionCard)
    .where(eq(practiceSessionCard.sessionId, sessionId))
    .orderBy(practiceSessionCard.position)
    .then((rows) => rows.map(({ cardId }) => cardId));
}

async function sessionRow(ctx: Ctx, id: string) {
  const [found] = await ctx.db
    .select({
      presetId: practiceSession.presetId,
      finishedAt: practiceSession.finishedAt,
    })
    .from(practiceSession)
    .where(eq(practiceSession.id, id));
  return found;
}

describe('repeatSession', () => {
  test('starts a session on the cards answered Review, under the same preset, and finishes this one', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, presetId, reviewed } = await answeredSession(ada, [
      'review',
      'got_it',
      'review',
      'skip',
      'review',
    ]);

    const { id } = await repeatSession(ada, { sessionId });

    expect((await deckOf(ada, id)).toSorted()).toEqual(reviewed.toSorted());
    expect(await sessionRow(ada, id)).toEqual({ presetId, finishedAt: null });
    expect((await sessionRow(ada, sessionId))?.finishedAt).toEqual(NOW);
  });

  test('keeps the id the browser made, so it can open the new session at once', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId } = await answeredSession(ada, ['review']);
    const id = uuidv7();

    expect(await repeatSession(ada, { sessionId, id })).toEqual({ id });
  });

  test('leaves out a card removed from its doc since', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId, reviewed } = await answeredSession(ada, [
      'review',
      'review',
    ]);
    const [removed, kept] = reviewed;
    if (removed === undefined) throw new Error('No card to remove');
    await ada.db
      .update(card)
      .set({ removedAt: NOW })
      .where(eq(card.id, removed));

    const { id } = await repeatSession(ada, { sessionId });

    expect(await deckOf(ada, id)).toEqual([kept]);
  });

  test('answers NOT_FOUND with no card to review, and leaves the session open', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { sessionId } = await answeredSession(ada, ['got_it', 'skip']);

    await expect(repeatSession(ada, { sessionId })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect((await sessionRow(ada, sessionId))?.finishedAt).toBeNull();
  });

  test("answers NOT_FOUND for another user's session, and leaves it open", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const { sessionId } = await answeredSession(ada, ['review']);

    await expect(repeatSession(bob, { sessionId })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect((await sessionRow(ada, sessionId))?.finishedAt).toBeNull();
  });
});
