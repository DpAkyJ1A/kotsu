import { expect, type Page } from '@playwright/test';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { shelf } from '@/server/db/schema/shelves';

import { actionAnswered, signInWithCode, test, userIdOf } from './fixtures';

test.use({ locale: 'en-US' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

const LIGHT = 'rgb(255, 255, 255)';
const DARK = 'rgb(18, 18, 20)';

test.beforeEach(async ({ page, visitor }) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
});

function paletteOf(page: Page) {
  return page.getByRole('dialog', { name: 'Search and commands' });
}

async function seedShelves(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  await db.insert(shelf).values([
    { userId, name: 'Spanish', color: 'violet', position: 'a0' },
    { userId, name: 'German', color: 'amber', position: 'a1' },
  ]);
}

async function runFromPalette(page: Page, option: string) {
  await page.keyboard.press('ControlOrMeta+K');
  await paletteOf(page).getByRole('option', { name: option }).click();
}

test('⌘K or Ctrl+K opens the palette, and a section opens from it', async ({
  page,
}) => {
  await runFromPalette(page, 'Practice');
  await expect(page).toHaveURL('/practice');

  await runFromPalette(page, 'Calendar');
  await expect(page).toHaveURL('/calendar');
  await expect(page).toHaveTitle('Calendar · Kotsu');
  await expect(paletteOf(page)).toBeHidden();
});

test('the search field in the sidebar opens the palette', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The sidebar is for wide screens');

  await page
    .locator('aside')
    .getByRole('button', { name: 'Search', exact: true })
    .click();
  await expect(paletteOf(page).getByRole('combobox')).toBeFocused();
  await page.keyboard.type('clo');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/clock');
  await expect(paletteOf(page)).toBeHidden();
});

test('the palette flips the theme and saves it to the account', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('body')).toHaveCSS('background-color', DARK);

  const saved = actionAnswered(page);
  await runFromPalette(page, 'Toggle theme');
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT);
  await saved;

  await page.context().clearCookies({ name: 'theme' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT);
});

test('a new doc is made in the shelf picked in the palette and opens', async ({
  page,
  db,
  visitor,
  isMobile,
}) => {
  await seedShelves(db, visitor.email);
  await page.reload();
  const palette = paletteOf(page);

  await page.keyboard.press('ControlOrMeta+K');
  await expect(
    palette.getByRole('option', { name: /^New doc in/ }),
  ).toHaveCount(0);
  await page.keyboard.type('new doc spa');
  await expect(palette.getByRole('option', { name: /^New doc in/ })).toHaveText(
    ['New doc in Spanish…'],
  );
  await palette.getByRole('option', { name: 'New doc in Spanish…' }).click();

  const form = palette.getByRole('form', { name: 'New doc in Spanish…' });
  await expect(form.getByRole('textbox', { name: 'Doc title' })).toBeFocused();
  await page.keyboard.type('Verbs');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/docs\/[^/]+$/);
  await expect(palette).toBeHidden();
  const main = page.getByRole('main');
  await expect(main.getByRole('textbox', { name: 'Doc title' })).toHaveValue(
    'Verbs',
  );
  await expect(
    main.getByRole('link', { name: /Spanish$/ }).filter({ visible: true }),
  ).toBeVisible();
  if (!isMobile) {
    await expect(main.getByRole('textbox', { name: 'Doc text' })).toBeFocused();
  }
});

test('Escape on the new doc step goes back to the same list', async ({
  page,
  db,
  visitor,
}) => {
  await seedShelves(db, visitor.email);
  await page.reload();
  const palette = paletteOf(page);

  await page.keyboard.press('ControlOrMeta+K');
  await page.keyboard.type('new doc ger');
  await palette.getByRole('option', { name: 'New doc in German…' }).click();
  await expect(
    palette.getByRole('textbox', { name: 'Doc title' }),
  ).toBeFocused();

  await page.keyboard.press('Escape');
  const search = palette.getByRole('combobox');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('new doc ger');
  await expect(
    palette.getByRole('option', { name: 'New doc in German…' }),
  ).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();
});

test('a doc made from the palette opened from the sidebar keeps the cursor', async ({
  page,
  db,
  visitor,
  isMobile,
}) => {
  test.skip(isMobile, 'The sidebar is for wide screens');
  await seedShelves(db, visitor.email);
  await page.reload();

  await page
    .locator('aside')
    .getByRole('button', { name: 'Search', exact: true })
    .click();
  await page.keyboard.type('new doc spa');
  await paletteOf(page)
    .getByRole('option', { name: 'New doc in Spanish…' })
    .click();
  await page.keyboard.type('Verbs');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/docs\/[^/]+$/);
  await expect(
    page.getByRole('main').getByRole('textbox', { name: 'Doc text' }),
  ).toBeFocused();
});
