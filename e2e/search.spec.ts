import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { card } from '@/server/db/schema/cards';
import { item, shelf } from '@/server/db/schema/shelves';

import { signInWithCode, test, userIdOf } from './fixtures';

const TEXT = 'Tener and venir change their stem in the past tense.';
const FRONT = 'How do you say «I had» in Spanish?';
const BACK = 'Tuve, from tener.';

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

async function seedSpanish(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'violet', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const blockId = randomUUID();
  const [doc] = await db
    .insert(item)
    .values({
      userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Irregular verbs',
      position: 'a0',
      plainText: `${TEXT}\n${FRONT}\n${BACK}`,
      content: {
        type: 'doc',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: TEXT }] },
          cardNode(blockId),
        ],
      },
    })
    .returning({ id: item.id });
  if (!doc) throw new Error('No doc');
  await db.insert(card).values({
    userId,
    itemId: doc.id,
    blockId,
    position: 0,
    front: FRONT,
    frontMarkdown: FRONT,
    back: `${BACK}\n`,
  });
  return { shelfId: spanish.id, docId: doc.id, blockId };
}

function cardNode(blockId: string) {
  return {
    type: 'details',
    attrs: { blockId },
    content: [
      { type: 'detailsSummary', content: [{ type: 'text', text: FRONT }] },
      {
        type: 'detailsContent',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: BACK }] },
        ],
      },
    ],
  };
}

function paletteOf(page: Page) {
  return page.getByRole('dialog', { name: 'Search and commands' });
}

async function searchThePalette(page: Page, query: string) {
  await page.keyboard.press('ControlOrMeta+K');
  await paletteOf(page).getByRole('combobox').fill(query);
}

test('⌘K finds a doc by a word in its text, marks the word, and opens the doc', async ({
  page,
  db,
  visitor,
}) => {
  const { docId } = await seedSpanish(db, visitor.email);

  await searchThePalette(page, 'stem');
  const docs = paletteOf(page).getByRole('group', { name: 'Docs' });
  const found = docs.getByRole('option', { name: /Irregular verbs/ });
  await expect(found).toContainText('Spanish');
  await expect(found.locator('mark')).toHaveText('stem');

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`/docs/${docId}?q=stem`);
  await expect(paletteOf(page)).toBeHidden();
});

test('⌘K finds a card by its answer and opens the doc at the card', async ({
  page,
  db,
  visitor,
}) => {
  const { docId, blockId } = await seedSpanish(db, visitor.email);

  await searchThePalette(page, 'tuve');
  await paletteOf(page)
    .getByRole('group', { name: 'Cards' })
    .getByRole('option', { name: /I had/ })
    .click();

  await expect(page).toHaveURL(`/docs/${docId}#${blockId}`);
});

test('⌘K finds a shelf by its name with a typo', async ({
  page,
  db,
  visitor,
}) => {
  const { shelfId } = await seedSpanish(db, visitor.email);

  await searchThePalette(page, 'spansh');
  await paletteOf(page)
    .getByRole('group', { name: 'Shelves' })
    .getByRole('option', { name: 'Spanish' })
    .click();

  await expect(page).toHaveURL(`/shelves/${shelfId}`);
});

test('⌘K lists the matching sections first, the found docs under them', async ({
  page,
  db,
  visitor,
}) => {
  const userId = await userIdOf(db, visitor.email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'violet', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  await db.insert(item).values({
    userId,
    shelfId: spanish.id,
    kind: 'doc',
    title: 'Practice phrases',
    position: 'a0',
  });

  await searchThePalette(page, 'practice');
  const options = paletteOf(page).getByRole('option');

  await expect(options).toHaveText(['Practice', /Practice phrases/]);
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
});

test('⌘K says so when nothing is found', async ({ page }) => {
  await searchThePalette(page, 'zzyzx');

  await expect(paletteOf(page).getByText('Nothing found')).toBeVisible();
});

test('the Search tab finds a doc, and Back from it brings the same results', async ({
  page,
  db,
  visitor,
}) => {
  const { docId } = await seedSpanish(db, visitor.email);
  await page.goto('/search');
  await expect(page).toHaveTitle('Search · Kotsu');

  await page.getByRole('combobox').fill('past tense');
  await expect(page).toHaveURL('/search?q=past+tense');
  await page.getByRole('option', { name: /Irregular verbs/ }).click();
  await expect(page).toHaveURL(`/docs/${docId}?q=past+tense`);

  await page.goBack();
  await expect(page).toHaveURL('/search?q=past+tense');
  await expect(page.getByRole('combobox')).toHaveValue('past tense');
  await expect(
    page.getByRole('option', { name: /Irregular verbs/ }),
  ).toBeVisible();
});
