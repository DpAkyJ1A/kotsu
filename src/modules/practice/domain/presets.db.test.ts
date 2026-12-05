import { eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { describe, expect } from 'vitest';

import type { Ctx } from '@/server/ctx/load-ctx';
import { isWriteLockTaken } from '@/server/ctx/testing';
import {
  practicePresetSource,
  practiceSession,
} from '@/server/db/schema/practice';
import { item } from '@/server/db/schema/shelves';
import { dbTest as test } from '@/server/db/testing';

import { MAX_CARDS_PER_SET } from '../core/source';
import { deletePreset, movePreset, renamePreset, savePreset } from './presets';
import { getSetup } from './queries';
import { startSession } from './start-session';
import { insertCards, insertDoc, insertShelf, signIn } from './testing';

const PLAIN = { mix: false, favourWeak: false };

async function spanishSets(ctx: Ctx) {
  const spanish = await insertShelf(ctx, 'Spanish');
  const kitchen = await insertDoc(ctx, spanish, 'Kitchen', 'a0');
  const travel = await insertDoc(ctx, spanish, 'Travel', 'a1');
  await insertCards(ctx, kitchen, ['new', 'new', 'new']);
  await insertCards(ctx, travel, ['new']);
  return { spanish, kitchen, travel };
}

async function presetsOf(ctx: Ctx) {
  return (await getSetup(ctx)).presets;
}

async function namesOf(ctx: Ctx) {
  return (await presetsOf(ctx)).map(({ name }) => name);
}

async function saveNamed(ctx: Ctx, name: string, itemId: string) {
  return savePreset(ctx, {
    name,
    sources: [{ itemId, count: 1 }],
    ...PLAIN,
  });
}

describe('savePreset', () => {
  test("takes the user's write lock, so two presets saved at once never share a place", async ({
    db,
    pool,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);

    expect(await isWriteLockTaken(pool, ada.userId)).toBe(false);
    await saveNamed(ada, 'Daily mix', kitchen);
    expect(await isWriteLockTaken(pool, ada.userId)).toBe(true);
  });

  test('keeps the sets in their order with the options, and getSetup lists it', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { spanish, kitchen } = await spanishSets(ada);

    const { id } = await savePreset(ada, {
      name: '  Daily mix ',
      sources: [
        { itemId: kitchen, count: 2 },
        { shelfId: spanish, count: 3 },
      ],
      mix: true,
      favourWeak: false,
    });

    expect(await presetsOf(ada)).toEqual([
      {
        id,
        name: 'Daily mix',
        mix: true,
        favourWeak: false,
        sources: [
          { itemId: kitchen, count: 2 },
          { shelfId: spanish, count: 3 },
        ],
      },
    ]);
  });

  test('keeps the id the browser made, and puts a new preset after the others', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);
    await saveNamed(ada, 'Daily mix', kitchen);
    const id = uuidv7();

    expect(
      await savePreset(ada, {
        id,
        name: 'Spanish only',
        sources: [{ itemId: kitchen, count: 1 }],
        ...PLAIN,
      }),
    ).toEqual({ id });
    expect(await namesOf(ada)).toEqual(['Daily mix', 'Spanish only']);
  });

  test('saved again with its id, a preset takes the new name, options and sets and keeps its place', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { spanish, kitchen, travel } = await spanishSets(ada);
    const { id } = await saveNamed(ada, 'Daily mix', kitchen);
    await saveNamed(ada, 'Spanish only', kitchen);

    await savePreset(ada, {
      id,
      name: 'Morning',
      sources: [
        { shelfId: spanish, count: 4 },
        { itemId: travel, count: 1 },
      ],
      mix: true,
      favourWeak: true,
    });

    expect(await presetsOf(ada)).toEqual([
      {
        id,
        name: 'Morning',
        mix: true,
        favourWeak: true,
        sources: [
          { shelfId: spanish, count: 4 },
          { itemId: travel, count: 1 },
        ],
      },
      expect.objectContaining({ name: 'Spanish only' }),
    ]);
  });

  test('answers LIMIT for more than MAX_CARDS_PER_SET cards from one set', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);

    await expect(
      savePreset(ada, {
        name: 'Too many',
        sources: [{ itemId: kitchen, count: MAX_CARDS_PER_SET + 1 }],
        ...PLAIN,
      }),
    ).rejects.toMatchObject({ code: 'LIMIT' });
  });

  test.for<[string, { name?: string; sources?: [] }]>([
    ['no sets', { sources: [] }],
    ['a blank name', { name: '   ' }],
    ['a name over 60 characters', { name: 'a'.repeat(61) }],
  ])('answers VALIDATION for %s', async ([, input], { db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);

    await expect(
      savePreset(ada, {
        name: 'Daily mix',
        sources: [{ itemId: kitchen, count: 1 }],
        ...PLAIN,
        ...input,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
  });
});

describe('getSetup', () => {
  test('a deleted doc leaves its presets, and a preset that lost its last set stays, empty', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { spanish, kitchen, travel } = await spanishSets(ada);
    await savePreset(ada, {
      name: 'Daily mix',
      sources: [
        { itemId: kitchen, count: 2 },
        { shelfId: spanish, count: 1 },
      ],
      ...PLAIN,
    });
    await saveNamed(ada, 'Kitchen only', kitchen);
    await saveNamed(ada, 'Travel only', travel);

    await db.delete(item).where(eq(item.id, kitchen));

    expect(
      (await presetsOf(ada)).map(({ name, sources }) => ({ name, sources })),
    ).toEqual([
      { name: 'Daily mix', sources: [{ shelfId: spanish, count: 1 }] },
      { name: 'Kitchen only', sources: [] },
      { name: 'Travel only', sources: [{ itemId: travel, count: 1 }] },
    ]);
  });
});

describe('renamePreset', () => {
  test('gives a preset a new name', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);
    const { id } = await saveNamed(ada, 'Daily mix', kitchen);

    await renamePreset(ada, { id, name: ' Morning ' });

    expect(await namesOf(ada)).toEqual(['Morning']);
  });
});

describe('movePreset', () => {
  test('puts a preset after another one, or first after nothing', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);
    const daily = await saveNamed(ada, 'Daily', kitchen);
    const interview = await saveNamed(ada, 'Interview', kitchen);
    const spanish = await saveNamed(ada, 'Spanish', kitchen);

    await movePreset(ada, { id: daily.id, after: interview.id });
    expect(await namesOf(ada)).toEqual(['Interview', 'Daily', 'Spanish']);

    await movePreset(ada, { id: spanish.id });
    expect(await namesOf(ada)).toEqual(['Spanish', 'Interview', 'Daily']);
  });
});

describe('deletePreset', () => {
  test('removes the preset and its sets, and the sessions started from it stay', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { kitchen } = await spanishSets(ada);
    const preset = await saveNamed(ada, 'Daily mix', kitchen);
    const session = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 1 }],
      ...PLAIN,
      presetId: preset.id,
    });

    await deletePreset(ada, preset);

    expect(await presetsOf(ada)).toEqual([]);
    expect(
      await db
        .select()
        .from(practicePresetSource)
        .where(eq(practicePresetSource.presetId, preset.id)),
    ).toEqual([]);
    expect(
      await db
        .select({ presetId: practiceSession.presetId })
        .from(practiceSession)
        .where(eq(practiceSession.id, session.id)),
    ).toEqual([{ presetId: null }]);
  });
});

describe("another user's", () => {
  test("presets can't be seen, saved over, renamed, moved or deleted: NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const { kitchen } = await spanishSets(ada);
    const { id } = await saveNamed(ada, 'Daily mix', kitchen);
    const bobs = await spanishSets(bob);

    expect(await presetsOf(bob)).toEqual([]);
    await expect(
      savePreset(bob, {
        id,
        name: 'Taken',
        sources: [{ itemId: bobs.kitchen, count: 1 }],
        ...PLAIN,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      renamePreset(bob, { id, name: 'Taken' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(movePreset(bob, { id })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(deletePreset(bob, { id })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(await presetsOf(ada)).toEqual([
      expect.objectContaining({ id, name: 'Daily mix' }),
    ]);
  });

  test("a sheet can't be put in a preset, only a doc: NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const spanish = await insertShelf(ada, 'Spanish');
    const [sheet] = await db
      .insert(item)
      .values({
        userId: ada.userId,
        shelfId: spanish,
        kind: 'sheet',
        title: 'Applications',
        position: 'a0',
      })
      .returning({ id: item.id });

    await expect(
      savePreset(ada, {
        name: 'Sheets',
        sources: [{ itemId: sheet?.id ?? '', count: 1 }],
        ...PLAIN,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test("docs and shelves can't be put in a preset: NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const { spanish, kitchen } = await spanishSets(ada);

    for (const source of [{ itemId: kitchen }, { shelfId: spanish }]) {
      await expect(
        savePreset(bob, {
          name: 'Borrowed',
          sources: [{ ...source, count: 1 }],
          ...PLAIN,
        }),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    }
  });
});
