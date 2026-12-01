import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { card } from '@/server/db/schema/cards';
import {
  practicePreset,
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';

import { actionAnswered, signInWithCode, test, userIdOf } from './fixtures';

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
        frontMarkdown: `${title} question ${String(position)}`,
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
  const kitchen = page.getByRole('spinbutton', { name: 'Cards from Kitchen' });
  await expect(kitchen).toHaveValue('10');
  const more = page.getByRole('button', { name: 'More cards from Kitchen' });
  await expect(more).toBeFocused();
  await more.click();
  await expect(kitchen).toHaveValue('11');
  await page.getByRole('button', { name: 'Add Spanish' }).click();
  await expect(
    page
      .getByRole('region', { name: 'Session' })
      .getByText('15 cards', { exact: true }),
  ).toBeVisible();

  await page.getByRole('switch', { name: 'Mix sets' }).click();
  await startButtonOf(page).click();

  await expect(page).toHaveURL(SESSION_URL);
  await expect(page.getByText('1 of 15')).toBeVisible();
  const sessionId = SESSION_URL.exec(page.url())?.[1] ?? '';
  expect(await deckSizeOf(db, sessionId)).toBe(15);

  await page.getByRole('link', { name: 'Exit' }).click();
  await expect(page).toHaveURL('/practice');
  await expect(
    page.getByRole('switch', { name: 'Mix sets' }),
  ).not.toBeChecked();
  await expect(page.getByRole('switch', { name: 'Favour weak' })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Add Kitchen' })).toBeVisible();
});

test('takes a typed number of cards and starts with the keyboard', async ({
  page,
  db,
  visitor,
}) => {
  await seedSpanish(db, visitor.email);
  await page.goto('/practice');

  await page.getByRole('button', { name: 'Add Kitchen' }).click();
  const kitchen = page.getByRole('spinbutton', { name: 'Cards from Kitchen' });
  await kitchen.click();
  await page.keyboard.type('11');
  await page.keyboard.press('ControlOrMeta+Enter');

  await expect(page).toHaveURL(SESSION_URL);
  await expect(page.getByText('1 of 11')).toBeVisible();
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

function chipOf(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function saveAsPreset(page: Page, name: string) {
  await page.getByRole('button', { name: 'Save as preset' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill(name);
  const saved = actionAnswered(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await saved;
}

test('saves the set-up as a preset, loads it back and starts a session from it', async ({
  page,
  db,
  visitor,
}) => {
  await seedSpanish(db, visitor.email);
  await page.goto('/practice');
  await expect(
    page.getByRole('button', { name: 'Save as preset' }),
  ).toBeDisabled();

  await page.getByRole('button', { name: 'Add Kitchen' }).click();
  await page.getByRole('switch', { name: 'Favour weak' }).click();
  await saveAsPreset(page, 'Daily mix');
  await expect(chipOf(page, 'Daily mix')).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.reload();
  await page.getByRole('switch', { name: 'Favour weak' }).click();
  await expect(chipOf(page, 'Daily mix')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await chipOf(page, 'Daily mix').click();
  await expect(chipOf(page, 'Daily mix')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(
    page.getByRole('spinbutton', { name: 'Cards from Kitchen' }),
  ).toHaveValue('10');
  await expect(
    page.getByRole('switch', { name: 'Favour weak' }),
  ).not.toBeChecked();
  await startButtonOf(page).click();

  await expect(page).toHaveURL(SESSION_URL);
  const sessionId = SESSION_URL.exec(page.url())?.[1] ?? '';
  const [preset] = await db
    .select({ id: practicePreset.id })
    .from(practicePreset)
    .where(eq(practicePreset.userId, await userIdOf(db, visitor.email)));
  expect(
    await db
      .select({ presetId: practiceSession.presetId })
      .from(practiceSession)
      .where(eq(practiceSession.id, sessionId)),
  ).toEqual([{ presetId: preset?.id }]);
});

test('a loaded preset that was changed offers Update, and keeps the change', async ({
  page,
  db,
  visitor,
}) => {
  await seedSpanish(db, visitor.email);
  await page.goto('/practice');
  await page.getByRole('button', { name: 'Add Kitchen' }).click();
  await saveAsPreset(page, 'Daily mix');

  await page.getByRole('button', { name: 'More cards from Kitchen' }).click();
  await expect(chipOf(page, 'Daily mix')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  const updated = actionAnswered(page);
  await page.getByRole('button', { name: 'Update “Daily mix”' }).click();
  await updated;
  await expect(chipOf(page, 'Daily mix')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(
    page.getByRole('button', { name: 'Update “Daily mix”' }),
  ).toBeHidden();

  await page.reload();
  await chipOf(page, 'Daily mix').click();
  await expect(
    page.getByRole('spinbutton', { name: 'Cards from Kitchen' }),
  ).toHaveValue('11');
});

test('renames, moves and deletes a preset from its menu', async ({
  page,
  db,
  visitor,
}) => {
  await seedSpanish(db, visitor.email);
  await page.goto('/practice');
  await page.getByRole('button', { name: 'Add Kitchen' }).click();
  await saveAsPreset(page, 'Daily mix');
  await saveAsPreset(page, 'Interview');
  const presets = page.getByRole('list', { name: 'Presets' });

  await page.getByRole('button', { name: 'Options for Daily mix' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Preset name' }).fill('Morning');
  const renamed = actionAnswered(page);
  await page.keyboard.press('Enter');
  await renamed;
  await expect(chipOf(page, 'Morning')).toBeFocused();

  await page.getByRole('button', { name: 'Options for Morning' }).click();
  await expect(
    page.getByRole('menuitem', { name: /^Move (up|left)$/ }),
  ).toBeDisabled();
  const moved = actionAnswered(page);
  await page.getByRole('menuitem', { name: /^Move (down|right)$/ }).click();
  await moved;
  await expect(presets.locator('button[aria-pressed]')).toHaveText([
    'Interview',
    'Morning',
  ]);

  await page.getByRole('button', { name: 'Options for Interview' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const deleted = actionAnswered(page);
  await page
    .getByRole('dialog', { name: 'Delete “Interview”?' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await deleted;
  await expect(chipOf(page, 'Morning')).toBeFocused();

  await page.reload();
  await expect(presets.locator('button[aria-pressed]')).toHaveText(['Morning']);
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
