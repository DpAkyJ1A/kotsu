import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import { setCardStatus } from '@/modules/cards/api';
import { createShelf } from '@/modules/shelves/api';
import { createUser } from '@/server/auth/testing';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { card } from '@/server/db/schema/cards';
import { item } from '@/server/db/schema/shelves';
import { dbTest as test } from '@/server/db/testing';
import { callTool, connectAs } from '@/server/mcp/testing';

import { LONGEST_CARD_BACK } from '../core/doc';
import { DEEPER_THAN_THE_STACK } from '../core/markdown/testing';
import { createDocFromMarkdown } from './commands';
import {
  appendToDocTool,
  createCardsTool,
  createDocTool,
  readDocTool,
} from './mcp-tools';

const NOW = new Date('2026-12-04T09:00:00Z');
const MISSING_ID = '019a9c3e-0000-7000-8000-000000000000';
const QUOTES_AS_DEEP_AS_A_BACK_HOLDS = '>'.repeat(LONGEST_CARD_BACK - 1);

function words(houseOpening: string, dogOpening: string) {
  return [
    '# Casa',
    '',
    houseOpening,
    '<summary>la casa</summary>',
    '',
    'the house',
    '',
    '</details>',
    '',
    dogOpening,
    '<summary>el perro</summary>',
    '',
    'the dog',
    '',
    '</details>',
    '',
  ].join('\n');
}

async function signIn(db: Db, email: string) {
  return ctxOf(db, await createUser(db, email), NOW);
}

describe('read_doc', () => {
  test('reads a doc as Markdown, each card marked with its status', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Spanish' });
    const doc = await createDocFromMarkdown(ada, {
      shelfId: shelf.id,
      title: 'Words',
      markdown: words('<details>', '<details>'),
    });
    const [house] = await ada.db
      .select({ id: card.id })
      .from(card)
      .where(eq(card.front, 'la casa'));
    if (!house) throw new Error('No card for la casa');
    await setCardStatus(ada, house.id, 'review');

    const read = await callTool(
      await connectAs(ada, [readDocTool]),
      'read_doc',
      { id: doc.id },
    );

    expect(read).toEqual({
      isError: false,
      text: words(
        '<details data-status="review">',
        '<details data-status="new">',
      ),
    });
  });

  test("another user's doc, or one that isn't there, is NOT_FOUND", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const bobs = await createDocFromMarkdown(bob, {
      shelfId: (await createShelf(bob, { name: 'Mine' })).id,
      title: 'Secrets',
      markdown: 'mine\n',
    });
    const client = await connectAs(ada, [readDocTool]);

    for (const id of [bobs.id, MISSING_ID]) {
      expect(await callTool(client, 'read_doc', { id })).toEqual({
        isError: true,
        text: expect.stringMatching(/^NOT_FOUND: /) as string,
      });
    }
  });
});

const WRITE_TOOLS = [
  createDocTool,
  appendToDocTool,
  createCardsTool,
  readDocTool,
];

describe('create_doc', () => {
  test('makes a doc on the shelf from Markdown, its cards new, and answers its id and how many cards it made', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Spanish' });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const created = await callTool(client, 'create_doc', {
      shelfId: shelf.id,
      title: 'Words',
      markdown: words('<details>', '<details>'),
    });
    const { id, ...rest } = JSON.parse(created.text) as { id: string };

    expect(created.isError).toBe(false);
    expect(rest).toEqual({ shelfId: shelf.id, title: 'Words', cards: 2 });
    expect(await callTool(client, 'read_doc', { id })).toEqual({
      isError: false,
      text: words('<details data-status="new">', '<details data-status="new">'),
    });
  });

  test('a Markdown table becomes a table read_doc writes back the same, its cells’ pipes escaped', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Interviews' });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');
    const plan = [
      '| # | What | Share |',
      '| --- | --- | --- |',
      '| 1 | **Story**: why us<br>why now | 10 \\| 30 |',
      '| 2 | Logistics |  |',
      '',
    ].join('\n');

    const created = await callTool(client, 'create_doc', {
      shelfId: shelf.id,
      title: 'Plan',
      markdown: plan,
    });
    const { id } = JSON.parse(created.text) as { id: string };

    expect(await callTool(client, 'read_doc', { id })).toEqual({
      isError: false,
      text: plan,
    });
  });

  test('a blank title is refused before the doc is made', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Spanish' });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const refused = await callTool(client, 'create_doc', {
      shelfId: shelf.id,
      title: '  ',
      markdown: 'hablo',
    });

    expect(refused).toEqual({
      isError: true,
      text: expect.stringContaining('title') as string,
    });
  });

  test('a card left open is refused, and no doc is made', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Spanish' });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const refused = await callTool(client, 'create_doc', {
      shelfId: shelf.id,
      title: 'Words',
      markdown: '<details>\n<summary>hablo</summary>\n\nI speak\n',
    });

    expect(refused).toEqual({
      isError: true,
      text: expect.stringContaining('A card is left open') as string,
    });
    expect(await db.select().from(item)).toEqual([]);
  });

  test('Markdown nested too deep to read is refused with a hint to flatten it, and no doc is made', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await createShelf(ada, { name: 'Spanish' });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const refused = await callTool(client, 'create_doc', {
      shelfId: shelf.id,
      title: 'Words',
      markdown: `${DEEPER_THAN_THE_STACK}hablo`,
    });

    expect(refused).toEqual({
      isError: true,
      text: expect.stringContaining('nests too deep') as string,
    });
    expect(await db.select().from(item)).toEqual([]);
  });

  test("another user's shelf is NOT_FOUND", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const bobs = await createShelf(bob, { name: 'Mine' });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    expect(
      await callTool(client, 'create_doc', {
        shelfId: bobs.id,
        title: 'Words',
        markdown: 'hablo',
      }),
    ).toEqual({
      isError: true,
      text: expect.stringMatching(/^NOT_FOUND: /) as string,
    });
  });
});

describe('append_to_doc and create_cards', () => {
  test('add Markdown and cards at the end of the doc and answer how many cards they added', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const doc = await createDocFromMarkdown(ada, {
      shelfId: (await createShelf(ada, { name: 'Spanish' })).id,
      title: 'Verbs',
      markdown: '# Verbs\n',
    });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const appended = await callTool(client, 'append_to_doc', {
      id: doc.id,
      markdown: 'Present tense:\n\n- hablo\n- hablas\n',
    });
    const created = await callTool(client, 'create_cards', {
      itemId: doc.id,
      cards: [{ front: 'hablar', back: 'to speak' }],
    });

    expect(appended).toEqual({ isError: false, text: '{"cards":0}' });
    expect(created).toEqual({ isError: false, text: '{"cards":1}' });
    expect((await callTool(client, 'read_doc', { id: doc.id })).text).toBe(
      [
        '# Verbs',
        '',
        'Present tense:',
        '',
        '- hablo',
        '- hablas',
        '',
        '<details data-status="new">',
        '<summary>hablar</summary>',
        '',
        'to speak',
        '',
        '</details>',
        '',
      ].join('\n'),
    );
  });

  test('append_to_doc refuses a card left open and leaves the doc as it was', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const doc = await createDocFromMarkdown(ada, {
      shelfId: (await createShelf(ada, { name: 'Spanish' })).id,
      title: 'Verbs',
      markdown: '# Verbs\n',
    });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const refused = await callTool(client, 'append_to_doc', {
      id: doc.id,
      markdown: '<details><summary>hablo</summary>I speak',
    });

    expect(refused).toEqual({
      isError: true,
      text: expect.stringContaining('A card is left open') as string,
    });
    expect((await callTool(client, 'read_doc', { id: doc.id })).text).toBe(
      '# Verbs\n',
    );
  });

  test('create_cards answers LIMIT for a back nested too deep to read, and leaves the doc as it was', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const doc = await createDocFromMarkdown(ada, {
      shelfId: (await createShelf(ada, { name: 'Spanish' })).id,
      title: 'Verbs',
      markdown: '# Verbs\n',
    });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    const refused = await callTool(client, 'create_cards', {
      itemId: doc.id,
      cards: [{ front: 'hablar', back: `${QUOTES_AS_DEEP_AS_A_BACK_HOLDS}x` }],
    });

    expect(refused).toEqual({
      isError: true,
      text: expect.stringMatching(/^LIMIT: /) as string,
    });
    expect((await callTool(client, 'read_doc', { id: doc.id })).text).toBe(
      '# Verbs\n',
    );
  });

  test("another user's doc is NOT_FOUND", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const bobs = await createDocFromMarkdown(bob, {
      shelfId: (await createShelf(bob, { name: 'Mine' })).id,
      title: 'Secrets',
      markdown: 'mine\n',
    });
    const client = await connectAs(ada, WRITE_TOOLS, 'read_write');

    for (const [name, args] of [
      ['append_to_doc', { id: bobs.id, markdown: 'hablo' }],
      ['create_cards', { itemId: bobs.id, cards: [{ front: 'a', back: 'b' }] }],
    ] as const) {
      expect(await callTool(client, name, args)).toEqual({
        isError: true,
        text: expect.stringMatching(/^NOT_FOUND: /) as string,
      });
    }
  });

  test('a read token sees none of the write tools', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const client = await connectAs(ada, WRITE_TOOLS, 'read');

    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name)).toEqual(['read_doc']);
  });
});
