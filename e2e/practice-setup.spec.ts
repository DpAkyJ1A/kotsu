import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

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

async function seedSpanish(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'violet', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const docs = await db
    .insert(item)
    .values([
      {
        userId,
        shelfId: spanish.id,
        kind: 'doc',
        title: 'Kitchen',
        position: 'a0',
      },
      {
        userId,
        shelfId: spanish.id,
        kind: 'doc',
        title: 'Travel',
        position: 'a1',
      },
    ])
    .returning({ id: item.id, title: item.title });
  const sizes: Record<string, number> = { Kitchen: 12, Travel: 3 };
  await db.insert(card).values(
    docs.flatMap(({ id, title }) =>
      Array.from({ length: sizes[title] ?? 0 }, (_, position) => ({
        userId,
        itemId: id,
        blockId: randomUUID(),
        position,
        front: `${title} question ${String(position)}`,
        back: `${title} answer ${String(position)}\n`,
      })),
    ),
  );
}

async function deckSizeOf(db: NodePgDatabase, sessionId: string) {
  const deck = await db
    .select({ cardId: practiceSessionCard.cardId })
    .from(practiceSessionCard)
    .where(eq(practiceSessionCard.sessionId, sessionId));
  return new Set(deck.map(({ cardId }) => cardId)).size;
}

function startButtonOf(page: Page) {
  return page.getByRole('button', { name: /^Start/ });
}

test('starts a session from a doc and its shelf, with the options picked', async ({
  page,
  db,
  visitor,
}) => {
  await seedSpanish(db, visitor.email);
  await page.goto('/practice');
  await expect(startButtonOf(page)).toBeDisabled();

  await page.getByRole('button', { name: 'Add Kitchen' }).click();
  const kitchen = page.getByRole('group', { name: 'Cards from Kitchen' });
  await expect(kitchen.getByRole('status')).toHaveText('10');
  const more = page.getByRole('button', { name: 'More cards from Kitchen' });
  await expect(more).toBeFocused();
  await more.click();
  await expect(kitchen.getByRole('status')).toHaveText('11');
  await page.getByRole('button', { name: 'Add Spanish' }).click();
  await expect(page.getByText('15 cards', { exact: true })).toBeVisible();

  await page.getByRole('switch', { name: 'Mix sets together' }).click();
  await startButtonOf(page).click();

  await expect(page).toHaveURL(SESSION_URL);
  await expect(page.getByText('15 cards')).toBeVisible();
  const sessionId = SESSION_URL.exec(page.url())?.[1] ?? '';
  expect(await deckSizeOf(db, sessionId)).toBe(15);

  await page.getByRole('link', { name: 'Exit' }).click();
  await expect(page).toHaveURL('/practice');
  await expect(
    page.getByRole('switch', { name: 'Mix sets together' }),
  ).not.toBeChecked();
  await expect(
    page.getByRole('switch', { name: 'Favour weak cards' }),
  ).toBeChecked();
  await expect(page.getByRole('button', { name: 'Add Kitchen' })).toBeVisible();
});

test('a set of few cards takes them all, and taking the last one off puts back its Add button', async ({
  page,
  db,
  visitor,
}) => {
  await seedSpanish(db, visitor.email);
  await page.goto('/practice');

  await page.getByRole('button', { name: 'Add Travel' }).click();
  await expect(
    page.getByRole('button', { name: 'More cards from Travel' }),
  ).toBeDisabled();
  const fewer = page.getByRole('button', { name: 'Fewer cards from Travel' });
  await expect(fewer).toBeFocused();
  await fewer.click();
  await fewer.click();
  await fewer.click();

  await expect(page.getByRole('button', { name: 'Add Travel' })).toBeFocused();
  await expect(startButtonOf(page)).toBeDisabled();
});

test('without cards, points to the shelves', async ({ page }) => {
  await page.goto('/practice');

  await expect(page.getByText('No cards to practise yet')).toBeVisible();
  await page.getByRole('link', { name: 'Go to Shelves' }).click();
  await expect(page).toHaveURL('/shelves');
});

test('an unknown session is not found', async ({ page }) => {
  const response = await page.goto(`/practice/${randomUUID()}`);

  expect(response?.status()).toBe(404);
});
