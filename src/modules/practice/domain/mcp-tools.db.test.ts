import { describe, expect } from 'vitest';

import { dbTest as test } from '@/server/db/testing';
import { callTool, connectAs } from '@/server/mcp/testing';

import { MAX_CARDS_PER_SET } from '../core/source';
import { createPracticePresetTool } from './mcp-tools';
import { getSetup } from './queries';
import { insertDoc, insertShelf, signIn } from './testing';

describe('create_practice_preset', () => {
  test('saves a preset with its sets in order, Mix and Favour weak on unless said otherwise, and answers its id', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelfId = await insertShelf(ada, 'Spanish');
    const itemId = await insertDoc(ada, shelfId, 'Verbs');
    const client = await connectAs(
      ada,
      [createPracticePresetTool],
      'read_write',
    );

    const daily = await callTool(client, 'create_practice_preset', {
      name: 'Daily Spanish',
      sources: [
        { itemId, count: 10 },
        { shelfId, count: 20 },
      ],
    });
    await callTool(client, 'create_practice_preset', {
      name: 'Verbs only',
      sources: [{ itemId, count: 5 }],
      mix: false,
      favourWeak: false,
    });

    expect(daily.isError).toBe(false);
    expect((await getSetup(ada)).presets).toEqual([
      {
        id: (JSON.parse(daily.text) as { id: string }).id,
        name: 'Daily Spanish',
        mix: true,
        favourWeak: true,
        sources: [
          { itemId, count: 10 },
          { shelfId, count: 20 },
        ],
      },
      expect.objectContaining({
        name: 'Verbs only',
        mix: false,
        favourWeak: false,
      }),
    ]);
  });

  test("another user's doc is NOT_FOUND", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const bobs = await insertDoc(
      bob,
      await insertShelf(bob, 'Mine'),
      'Secrets',
    );
    const client = await connectAs(
      ada,
      [createPracticePresetTool],
      'read_write',
    );

    expect(
      await callTool(client, 'create_practice_preset', {
        name: 'Theirs',
        sources: [{ itemId: bobs, count: 5 }],
      }),
    ).toEqual({
      isError: true,
      text: expect.stringMatching(/^NOT_FOUND: /) as string,
    });
  });

  test('more cards from one set than a set draws is LIMIT', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const mine = await insertDoc(
      ada,
      await insertShelf(ada, 'Spanish'),
      'Verbs',
    );
    const client = await connectAs(
      ada,
      [createPracticePresetTool],
      'read_write',
    );

    expect(
      await callTool(client, 'create_practice_preset', {
        name: 'Too many',
        sources: [{ itemId: mine, count: MAX_CARDS_PER_SET + 1 }],
      }),
    ).toEqual({
      isError: true,
      text: expect.stringMatching(/^LIMIT: /) as string,
    });
  });
});
