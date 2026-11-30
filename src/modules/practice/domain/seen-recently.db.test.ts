import { expect } from 'vitest';

import type { Ctx } from '@/server/ctx/load-ctx';
import { dbTest as test } from '@/server/db/testing';

import { answerCard } from './commands';
import { seenRecently } from './seen-recently';
import { startSession } from './start-session';
import { insertCards, insertDoc, insertShelf, signIn } from './testing';

async function docWithOneCard(ctx: Ctx, shelfId: string, title: string) {
  const id = await insertDoc(ctx, shelfId, title);
  const [cardId] = await insertCards(ctx, id, ['new']);
  return { id, cardId };
}

function sessionOn(ctx: Ctx, ...itemIds: string[]) {
  return startSession(ctx, {
    sources: itemIds.map((itemId) => ({ itemId, count: 1 })),
    mix: false,
    favourWeak: false,
  });
}

test('holds the cards answered in the two latest sessions: not earlier ones, not unanswered ones, not other users', async ({
  db,
}) => {
  const ada = await signIn(db, 'ada@example.com');
  const bob = await signIn(db, 'bob@example.com');
  const spanish = await insertShelf(ada, 'Spanish');
  const [oldest, middle, latest, unanswered] = await Promise.all(
    ['Oldest', 'Middle', 'Latest', 'Unanswered'].map((title) =>
      docWithOneCard(ada, spanish, title),
    ),
  );
  if (!oldest || !middle || !latest || !unanswered) {
    throw new Error('The docs were not inserted');
  }
  for (const doc of [oldest, middle]) {
    const { id } = await sessionOn(ada, doc.id);
    await answerCard(ada, { sessionId: id, position: 0, result: 'got_it' });
  }
  const { id } = await sessionOn(ada, latest.id, unanswered.id);
  await answerCard(ada, { sessionId: id, position: 0, result: 'skip' });
  const bobs = await docWithOneCard(bob, await insertShelf(bob, 'Bob'), 'Bob');
  const bobSession = await sessionOn(bob, bobs.id);
  await answerCard(bob, {
    sessionId: bobSession.id,
    position: 0,
    result: 'review',
  });

  expect(await seenRecently(ada)).toEqual(
    new Set([middle.cardId, latest.cardId]),
  );
});
