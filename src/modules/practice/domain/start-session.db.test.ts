import { eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { describe, expect } from 'vitest';

import type { Ctx } from '@/server/ctx/load-ctx';
import {
  practicePreset,
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { dbTest as test } from '@/server/db/testing';

import { MAX_CARDS_PER_SET } from '../core/source';
import { startSession } from './start-session';
import { insertCards, insertDoc, insertShelf, signIn } from './testing';

const PLAIN = { mix: false, favourWeak: false };

function deckOf(ctx: Ctx, sessionId: string) {
  return ctx.db
    .select({ cardId: practiceSessionCard.cardId })
    .from(practiceSessionCard)
    .where(eq(practiceSessionCard.sessionId, sessionId))
    .orderBy(practiceSessionCard.position)
    .then((rows) => rows.map(({ cardId }) => cardId));
}

async function spanishKitchen(ctx: Ctx) {
  const spanish = await insertShelf(ctx, 'Spanish');
  const kitchen = await insertDoc(ctx, spanish, 'Kitchen', 'a0');
  const travel = await insertDoc(ctx, spanish, 'Travel', 'a1');
  return {
    spanish,
    kitchen,
    travel,
    kitchenCards: await insertCards(ctx, kitchen, ['new', 'new', 'review']),
    travelCards: await insertCards(ctx, travel, ['new', 'got_it', 'review']),
  };
}

describe('startSession', () => {
  test('draws the asked number of cards from a doc, each once', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen, kitchenCards } = await spanishKitchen(ada);

    const { id } = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 2 }],
      ...PLAIN,
    });

    const deck = await deckOf(ada, id);
    expect(deck).toHaveLength(2);
    expect(new Set(deck).size).toBe(2);
    expect(kitchenCards).toEqual(expect.arrayContaining(deck));
  });

  test('keeps the id the browser made, so it can open the session at once', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishKitchen(ada);
    const id = uuidv7();

    const started = await startSession(ada, {
      id,
      sources: [{ itemId: kitchen, count: 2 }],
      ...PLAIN,
    });

    expect(started.id).toBe(id);
    expect(await deckOf(ada, id)).toHaveLength(2);
  });

  test("takes all of a doc's cards when it has fewer than asked", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen, kitchenCards } = await spanishKitchen(ada);

    const { id } = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 50 }],
      ...PLAIN,
    });

    expect((await deckOf(ada, id)).toSorted()).toEqual(kitchenCards.toSorted());
  });

  test("a doc and its shelf together: the shelf draws from the cards the doc didn't take, none twice", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { spanish, kitchen, kitchenCards, travelCards } =
      await spanishKitchen(ada);

    const { id } = await startSession(ada, {
      sources: [
        { itemId: kitchen, count: 3 },
        { shelfId: spanish, count: 3 },
      ],
      ...PLAIN,
    });

    expect((await deckOf(ada, id)).toSorted()).toEqual(
      [...kitchenCards, ...travelCards].toSorted(),
    );
  });

  test('the database refuses the same card twice in one deck', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishKitchen(ada);
    const { id } = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 1 }],
      ...PLAIN,
    });
    const [cardId] = await deckOf(ada, id);
    if (cardId === undefined) throw new Error('The deck is empty');

    await expect(
      db
        .insert(practiceSessionCard)
        .values({ sessionId: id, position: 1, userId: ada.userId, cardId }),
    ).rejects.toThrow();
  });

  test('with Mix off, plays the sets in the order chosen', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen, travel, kitchenCards, travelCards } =
      await spanishKitchen(ada);

    const { id } = await startSession(ada, {
      sources: [
        { itemId: travel, count: 3 },
        { itemId: kitchen, count: 3 },
      ],
      ...PLAIN,
    });

    const deck = await deckOf(ada, id);
    expect(deck.slice(0, 3).toSorted()).toEqual(travelCards.toSorted());
    expect(deck.slice(3).toSorted()).toEqual(kitchenCards.toSorted());
  });

  test('leaves out cards removed from their doc', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen, kitchenCards } = await spanishKitchen(ada);
    await insertCards(ada, kitchen, ['review'], ada.now);

    const { id } = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 10 }],
      ...PLAIN,
    });

    expect((await deckOf(ada, id)).toSorted()).toEqual(kitchenCards.toSorted());
  });

  test('remembers the preset it was started from', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishKitchen(ada);
    const [preset] = await db
      .insert(practicePreset)
      .values({ userId: ada.userId, name: 'Daily mix', position: 'a0' })
      .returning({ id: practicePreset.id });

    const { id } = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 1 }],
      ...PLAIN,
      presetId: preset?.id,
    });

    expect(
      await db
        .select({ presetId: practiceSession.presetId })
        .from(practiceSession)
        .where(eq(practiceSession.id, id)),
    ).toEqual([{ presetId: preset?.id }]);
  });

  test('leaves an earlier unfinished session open', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishKitchen(ada);
    const input = { sources: [{ itemId: kitchen, count: 1 }], ...PLAIN };
    const first = await startSession(ada, input);

    await startSession(ada, input);

    expect(
      await db
        .select({ finishedAt: practiceSession.finishedAt })
        .from(practiceSession)
        .where(eq(practiceSession.id, first.id)),
    ).toEqual([{ finishedAt: null }]);
  });

  test('answers LIMIT for more than MAX_CARDS_PER_SET cards from one set', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishKitchen(ada);

    await expect(
      startSession(ada, {
        sources: [{ itemId: kitchen, count: MAX_CARDS_PER_SET + 1 }],
        ...PLAIN,
      }),
    ).rejects.toMatchObject({ code: 'LIMIT' });
  });

  test('answers NOT_FOUND when the sets hold no live cards', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const empty = await insertDoc(
      ada,
      await insertShelf(ada, 'Empty'),
      'Empty',
    );

    await expect(
      startSession(ada, { sources: [{ itemId: empty, count: 5 }], ...PLAIN }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe("another user's", () => {
  test("cards can't be drawn: a session on their doc or shelf answers NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const { spanish, kitchen } = await spanishKitchen(ada);

    await expect(
      startSession(bob, {
        sources: [
          { itemId: kitchen, count: 5 },
          { shelfId: spanish, count: 5 },
        ],
        ...PLAIN,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test("preset can't start a session: NOT_FOUND", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const [preset] = await db
      .insert(practicePreset)
      .values({ userId: ada.userId, name: 'Daily mix', position: 'a0' })
      .returning({ id: practicePreset.id });
    const { kitchen } = await spanishKitchen(bob);

    await expect(
      startSession(bob, {
        sources: [{ itemId: kitchen, count: 1 }],
        ...PLAIN,
        presetId: preset?.id,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
