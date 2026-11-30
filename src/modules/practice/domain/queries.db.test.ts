import { describe, expect } from 'vitest';

import { dbTest as test } from '@/server/db/testing';

import { answerCard } from './commands';
import { deletePreset, savePreset } from './presets';
import { getSession, getSetup } from './queries';
import { startSession } from './start-session';
import { insertCards, insertDoc, insertShelf, NOW, signIn } from './testing';

describe('getSetup', () => {
  test("lists docs with live cards under their shelves, in the sidebar's order, with counts", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const jobs = await insertShelf(ada, 'Jobs', 'a1');
    const spanish = await insertShelf(ada, 'Spanish', 'a0');
    const travel = await insertDoc(ada, spanish, 'Travel', 'a1');
    const kitchen = await insertDoc(ada, spanish, 'Kitchen', 'a0');
    const react = await insertDoc(ada, jobs, 'React');
    await insertCards(ada, kitchen, ['new', 'review', 'review', 'got_it']);
    await insertCards(ada, kitchen, ['review'], ada.now);
    await insertCards(ada, travel, ['new']);
    await insertCards(ada, react, ['got_it']);
    await insertDoc(ada, jobs, 'No cards', 'a1');
    await insertDoc(ada, await insertShelf(ada, 'Empty', 'a2'), 'Plain');

    expect(await getSetup(ada)).toEqual({
      shelves: [
        {
          id: spanish,
          name: 'Spanish',
          color: 'violet',
          counts: { cards: 5, review: 2, new: 2 },
          docs: [
            {
              id: kitchen,
              title: 'Kitchen',
              counts: { cards: 4, review: 2, new: 1 },
            },
            {
              id: travel,
              title: 'Travel',
              counts: { cards: 1, review: 0, new: 1 },
            },
          ],
        },
        {
          id: jobs,
          name: 'Jobs',
          color: 'violet',
          counts: { cards: 1, review: 0, new: 0 },
          docs: [
            {
              id: react,
              title: 'React',
              counts: { cards: 1, review: 0, new: 0 },
            },
          ],
        },
      ],
      presets: [],
    });
  });
});

describe('getSession', () => {
  test('gives the deck in order with each card, its status, its answer and where it comes from', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const spanish = await insertShelf(ada, 'Spanish');
    const kitchen = await insertDoc(ada, spanish, 'Kitchen', 'a0');
    const travel = await insertDoc(ada, spanish, 'Travel', 'a1');
    await insertCards(ada, kitchen, ['review']);
    await insertCards(ada, travel, ['new']);
    const { id } = await startSession(ada, {
      sources: [
        { itemId: kitchen, count: 1 },
        { itemId: travel, count: 1 },
      ],
      mix: false,
      favourWeak: true,
    });
    await answerCard(ada, { sessionId: id, position: 1, result: 'skip' });

    const { startedAt, ...session } = await getSession(ada, { id });

    expect(startedAt).toBeInstanceOf(Date);
    expect(session).toEqual({
      id,
      presetName: null,
      finished: false,
      cards: [
        {
          position: 0,
          front: 'question 0',
          frontMarkdown: 'question 0',
          back: 'answer 0\n',
          status: 'review',
          result: null,
          answeredAt: null,
          itemId: kitchen,
          shelf: 'Spanish',
          color: 'violet',
          doc: 'Kitchen',
        },
        {
          position: 1,
          front: 'question 0',
          frontMarkdown: 'question 0',
          back: 'answer 0\n',
          status: 'new',
          result: 'skip',
          answeredAt: NOW,
          itemId: travel,
          shelf: 'Spanish',
          color: 'violet',
          doc: 'Travel',
        },
      ],
    });
  });
  test('is named after the preset it was started from, and stays when the preset is deleted', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const kitchen = await insertDoc(
      ada,
      await insertShelf(ada, 'Spanish'),
      'Kitchen',
    );
    await insertCards(ada, kitchen, ['new']);
    const options = { mix: false, favourWeak: false };
    const sources = [{ itemId: kitchen, count: 1 }];
    const preset = await savePreset(ada, {
      name: 'Daily mix',
      sources,
      ...options,
    });
    const { id } = await startSession(ada, {
      sources,
      ...options,
      presetId: preset.id,
    });

    expect(await getSession(ada, { id })).toMatchObject({
      presetName: 'Daily mix',
    });

    await deletePreset(ada, { id: preset.id });
    expect(await getSession(ada, { id })).toMatchObject({
      presetName: null,
      cards: [{ front: 'question 0' }],
    });
  });
});

describe("another user's", () => {
  test("cards stay out of the set-up, and sessions can't be read: NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const kitchen = await insertDoc(
      ada,
      await insertShelf(ada, 'Spanish'),
      'K',
    );
    await insertCards(ada, kitchen, ['new']);
    const { id } = await startSession(ada, {
      sources: [{ itemId: kitchen, count: 1 }],
      mix: false,
      favourWeak: false,
    });

    expect(await getSetup(bob)).toEqual({ shelves: [], presets: [] });
    await expect(getSession(bob, { id })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
