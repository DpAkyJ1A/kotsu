import { expect, type Page } from '@playwright/test';

import { actionAnswered, signInWithCode, test } from './fixtures';

const DOC_URL = /\/docs\/([\da-f-]{36})$/;

test.use({ locale: 'en-US' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

test.skip(
  ({ isMobile }) => isMobile,
  'The sidebar and the toolbar are for wide screens; phones get the Shelves tab',
);

test.beforeEach(async ({ page, visitor }) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
});

function sidebarShelvesOf(page: Page) {
  return page.getByRole('navigation', { name: /^shelves$/i });
}

function bodyOf(page: Page) {
  return page.getByRole('textbox', { name: 'Doc text' });
}

function saveStatusOf(page: Page) {
  return page.getByRole('main').getByRole('status');
}

function pickerOf(page: Page) {
  return page.getByRole('dialog', { name: 'Link' });
}

async function newShelf(page: Page, shelf: string) {
  const sidebar = sidebarShelvesOf(page);
  await sidebar.getByRole('button', { name: 'New shelf' }).click();
  await sidebar.getByRole('textbox', { name: 'Shelf name' }).fill(shelf);
  const answered = actionAnswered(page);
  await page.keyboard.press('Enter');
  await answered;
}

async function newDoc(page: Page, shelf: string, doc: string) {
  await sidebarShelvesOf(page)
    .getByRole('button', { name: `New doc on ${shelf}` })
    .click();
  await page
    .getByRole('dialog', { name: 'New doc' })
    .getByRole('textbox', { name: 'Doc title' })
    .fill(doc);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(DOC_URL);
  await expect(bodyOf(page)).toBeFocused();
  return DOC_URL.exec(page.url())?.[1] ?? '';
}

async function selectTheLast(page: Page, characters: number) {
  for (let step = 0; step < characters; step++) {
    await page.keyboard.press('Shift+ArrowLeft');
  }
}

test('words linked to a doc with ⌘K lead there after a reload, and hovering the link shows the doc and its shelf', async ({
  page,
}) => {
  await newShelf(page, 'Spanish');
  const irregularId = await newDoc(page, 'Spanish', 'Irregular verbs');
  await newDoc(page, 'Spanish', 'Verbs');
  await page.keyboard.type('Then practise the irregular ones');
  await selectTheLast(page, 'the irregular ones'.length);

  await page.keyboard.press('ControlOrMeta+k');
  await expect(pickerOf(page)).toBeVisible();
  await page.keyboard.type('irreg');
  await page.keyboard.press('Enter');
  await expect(pickerOf(page)).toBeHidden();
  await expect(saveStatusOf(page)).toHaveText('Saved');

  await page.reload();
  const link = bodyOf(page).getByRole('link', { name: 'the irregular ones' });
  await expect(link).toHaveAttribute('href', `/docs/${irregularId}`);
  await link.hover();
  await expect(pickerOf(page)).toContainText('Irregular verbsSpanish');

  await link.click();
  await expect(page).toHaveURL(`/docs/${irregularId}`);
  await expect(
    page.getByRole('main').getByRole('textbox', { name: 'Doc title' }),
  ).toHaveValue('Irregular verbs');
});

test('the slash menu puts a doc’s title as a link, and the link to a deleted doc is struck through', async ({
  page,
}) => {
  await newShelf(page, 'Guitar');
  await newDoc(page, 'Guitar', 'Open chords');
  await newDoc(page, 'Guitar', 'Practice plan');
  await page.keyboard.type('Warm up with /link');
  await page.keyboard.press('Enter');
  await page.keyboard.type('open ch');
  await page.keyboard.press('Enter');
  const link = bodyOf(page).getByRole('link', { name: 'Open chords' });
  await expect(link).toBeVisible();
  await expect(saveStatusOf(page)).toHaveText('Saved');

  await sidebarShelvesOf(page)
    .getByRole('button', { name: 'Options for Open chords' })
    .click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();

  await expect(link.locator('.line-through')).toHaveText('Open chords');
  await link.hover();
  await expect(pickerOf(page)).toContainText('This doc was deleted');
});

test('an address typed as Markdown is a link that opens in a new tab', async ({
  page,
  context,
}) => {
  await context.route('https://www.rae.es/**', (route) =>
    route.fulfill({ body: 'RAE' }),
  );
  await newShelf(page, 'Spanish');
  await newDoc(page, 'Spanish', 'Dictionary');
  await page.keyboard.type('Look it up on [the RAE](https://www.rae.es/ser)');
  const link = bodyOf(page).getByRole('link', { name: 'the RAE' });
  await expect(link).toHaveAttribute('href', 'https://www.rae.es/ser');
  await expect(saveStatusOf(page)).toHaveText('Saved');

  const popup = page.waitForEvent('popup');
  await link.click();

  await expect(await popup).toHaveURL('https://www.rae.es/ser');
  await expect(page).toHaveURL(DOC_URL);
});
