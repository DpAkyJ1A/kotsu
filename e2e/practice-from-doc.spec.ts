import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { CardStatus } from '@/lib/card-statuses';
import { card } from '@/server/db/schema/cards';
import { practiceSessionCard } from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';

import { signInWithCode, test, userIdOf } from './fixtures';

const SESSION_URL = /\/practice\/([\da-f-]{36})$/;

test.use({ locale: 'en-US' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

test.beforeEach(async ({ page, visitor }) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
});

type Docs = Record<string, readonly CardStatus[]>;

async function seedSpanish(db: NodePgDatabase, email: string, docs: Docs) {
  const userId = await userIdOf(db, email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'violet', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const ids: Record<string, string> = {};
  for (const [index, [title, statuses]] of Object.entries(docs).entries()) {
    const cards = statuses.map((status, position) => ({
      userId,
      blockId: randomUUID(),
      position,
      status,
      front: `${title} question ${String(position)}`,
      frontMarkdown: `${title} question ${String(position)}`,
      back: `${title} answer ${String(position)}\n`,
    }));
    const [doc] = await db
      .insert(item)
      .values({
        userId,
        shelfId: spanish.id,
        kind: 'doc',
        title,
        position: `a${String(index)}`,
        content: {
          type: 'doc',
          content: [...cards.map(cardNode), { type: 'paragraph' }],
        },
      })
      .returning({ id: item.id });
    if (!doc) throw new Error('No doc');
    ids[title] = doc.id;
    if (cards.length > 0) {
      await db
        .insert(card)
        .values(cards.map((row) => ({ ...row, itemId: doc.id })));
    }
  }
  return { shelfId: spanish.id, docIds: ids };
}

function cardNode({
  blockId,
  front,
  back,
}: {
  blockId: string;
  front: string;
  back: string;
}) {
  return {
    type: 'details',
    attrs: { blockId },
    content: [
      { type: 'detailsSummary', content: [{ type: 'text', text: front }] },
      {
        type: 'detailsContent',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: back.trim() }] },
        ],
      },
    ],
  };
}

async function deckOf(db: NodePgDatabase, page: Page) {
  await expect(page).toHaveURL(SESSION_URL);
  const sessionId = SESSION_URL.exec(page.url())?.[1] ?? '';
  const deck = await db
    .select({ front: card.front })
    .from(practiceSessionCard)
    .innerJoin(card, eq(card.id, practiceSessionCard.cardId))
    .where(eq(practiceSessionCard.sessionId, sessionId));
  return deck.map(({ front }) => front).sort();
}

test('a doc practises all its cards, and its button counts the ones not got yet', async ({
  page,
  db,
  visitor,
}) => {
  const { docIds } = await seedSpanish(db, visitor.email, {
    Kitchen: ['review', 'new', 'got_it'],
    Travel: ['new'],
  });
  await page.goto(`/docs/${docIds.Kitchen ?? ''}`);

  await page.getByRole('button', { name: 'Practice · 2' }).click();

  await expect(page.getByText('1 of 3')).toBeVisible();
  expect(await deckOf(db, page)).toEqual([
    'Kitchen question 0',
    'Kitchen question 1',
    'Kitchen question 2',
  ]);
});

test('the doc menu practises the doc too, with the same count', async ({
  page,
  db,
  visitor,
}) => {
  const { docIds } = await seedSpanish(db, visitor.email, {
    Kitchen: ['review', 'new', 'got_it'],
  });
  await page.goto(`/docs/${docIds.Kitchen ?? ''}`);

  await page
    .locator('[data-slot=doc-bar]')
    .getByRole('button', { name: 'Options for Kitchen' })
    .click();
  await page.getByRole('menuitem', { name: 'Practice · 2' }).click();

  await expect(page.getByText('1 of 3')).toBeVisible();
});

test('a doc with every card got shows a plain Practice, and a doc without cards none', async ({
  page,
  db,
  visitor,
}) => {
  const { docIds } = await seedSpanish(db, visitor.email, {
    Kitchen: ['got_it', 'got_it'],
    Notes: [],
  });

  await page.goto(`/docs/${docIds.Kitchen ?? ''}`);
  await expect(
    page.getByRole('button', { name: 'Practice', exact: true }),
  ).toBeVisible();

  await page.goto(`/docs/${docIds.Notes ?? ''}`);
  await expect(page.getByRole('textbox', { name: 'Doc text' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Practice/ })).toHaveCount(0);
});

test('a new card typed in the doc counts at once', async ({
  page,
  db,
  visitor,
}) => {
  const { docIds } = await seedSpanish(db, visitor.email, {
    Kitchen: ['got_it'],
  });
  await page.goto(`/docs/${docIds.Kitchen ?? ''}`);
  await expect(
    page.getByRole('button', { name: 'Practice', exact: true }),
  ).toBeVisible();

  await page.getByRole('textbox', { name: 'Doc text' }).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('/card');
  await page.keyboard.press('Enter');
  await page.keyboard.type('la cocina');

  await expect(
    page.getByRole('button', { name: 'Practice · 1' }),
  ).toBeVisible();
});

test('a shelf practises the cards of all its docs', async ({
  page,
  db,
  visitor,
}) => {
  const { shelfId } = await seedSpanish(db, visitor.email, {
    Kitchen: ['review', 'got_it'],
    Travel: ['new'],
    Notes: [],
  });
  await page.goto(`/shelves/${shelfId}`);

  const practiceCards = page.getByRole('button', { name: /^Practice cards/ });
  await expect(practiceCards).toContainText('3 cards · 1 to review · 1 new');
  await practiceCards.click();

  await expect(page.getByText('1 of 3')).toBeVisible();
  expect(await deckOf(db, page)).toEqual([
    'Kitchen question 0',
    'Kitchen question 1',
    'Travel question 0',
  ]);
});

test('a shelf without cards has no Practice cards', async ({
  page,
  db,
  visitor,
}) => {
  const { shelfId } = await seedSpanish(db, visitor.email, { Notes: [] });
  await page.goto(`/shelves/${shelfId}`);

  await expect(
    page.getByRole('main').getByRole('link', { name: 'Notes' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Practice cards/ }),
  ).toHaveCount(0);
});
