import { expect, type Page } from '@playwright/test';

import { actionAnswered, signInWithCode, test } from './fixtures';

const DOC_URL = /\/docs\/([\da-f-]{36})$/;
const UUID = '[\\da-f-]{36}';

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

function flashOf(page: Page) {
  return bodyOf(page).locator('.animate-anchor-flash');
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

async function openDoc(page: Page, doc: string) {
  await sidebarShelvesOf(page).getByRole('link', { name: doc }).click();
  await expect(
    page.getByRole('main').getByRole('textbox', { name: 'Doc title' }),
  ).toHaveValue(doc);
}

async function caretAtTheEnd(page: Page) {
  const body = bodyOf(page);
  const box = await body.boundingBox();
  await body.click({ position: { x: 8, y: (box?.height ?? 16) - 8 } });
}

async function selectTheLast(page: Page, characters: number) {
  for (let step = 0; step < characters; step++) {
    await page.keyboard.press('Shift+ArrowLeft');
  }
}

test('a heading picked under its doc in the link picker is where the link leads, scrolled to and marked', async ({
  page,
}) => {
  await newShelf(page, 'Spanish');
  const verbsId = await newDoc(page, 'Spanish', 'Verbs');
  await page.keyboard.type('## Presente\n');
  for (let line = 1; line <= 30; line++) {
    await page.keyboard.type(`Line ${String(line)}\n`);
  }
  await page.keyboard.type('## Pretérito\nHablé, hablaste, habló');
  await expect(saveStatusOf(page)).toHaveText('Saved');

  await newDoc(page, 'Spanish', 'Notes');
  await page.keyboard.type('Then the past tense');
  await selectTheLast(page, 'the past tense'.length);
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('verbs');
  await page.keyboard.press('ArrowRight');
  await expect(pickerOf(page).getByRole('option')).toHaveText([
    'Whole doc',
    'Presente',
    'Pretérito',
  ]);
  await page.keyboard.type('pret');
  await page.keyboard.press('Enter');
  const link = bodyOf(page).getByRole('link', { name: 'the past tense' });
  await expect(link).toHaveAttribute(
    'href',
    new RegExp(`^/docs/${verbsId}#${UUID}$`),
  );
  await expect(saveStatusOf(page)).toHaveText('Saved');

  await page.reload();
  await link.hover();
  await expect(pickerOf(page)).toContainText('VerbsSpanish› Pretérito');

  await link.click();
  await expect(page).toHaveURL(new RegExp(`/docs/${verbsId}#${UUID}$`));
  const heading = bodyOf(page).getByRole('heading', { name: 'Pretérito' });
  await expect(flashOf(page)).toHaveText('Pretérito');
  await expect(heading).toBeInViewport();
  await expect(flashOf(page)).toHaveCount(0);
});

test('a phrase copied with the shortcut and pasted over words leads to the phrase; rewritten, to its line; deleted, to a word that it is gone', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await newShelf(page, 'Spanish');
  await newDoc(page, 'Spanish', 'Verbs');
  await page.keyboard.type('Two of them\nSer y estar son verbos');
  await selectTheLast(page, 'verbos'.length);
  await page.keyboard.press('ControlOrMeta+Shift+l');
  await expect(page.getByText('Link copied')).toBeVisible();
  await expect(saveStatusOf(page)).toHaveText('Saved');

  await newDoc(page, 'Spanish', 'Notes');
  await page.keyboard.type('Look at the verbs');
  await selectTheLast(page, 'the verbs'.length);
  await page.keyboard.press('ControlOrMeta+v');
  const link = bodyOf(page).getByRole('link', { name: 'the verbs' });
  await expect(link).toHaveAttribute('href', /~verbos$/);
  await expect(saveStatusOf(page)).toHaveText('Saved');

  await link.click();
  await expect(flashOf(page)).toHaveText('verbos');

  await caretAtTheEnd(page);
  await selectTheLast(page, 'Ser y estar son verbos'.length);
  await page.keyboard.type('Ser y estar, dos palabras');
  await expect(saveStatusOf(page)).toHaveText('Saved');
  await openDoc(page, 'Notes');
  await link.click();
  await expect(flashOf(page)).toHaveText('Ser y estar, dos palabras');

  await caretAtTheEnd(page);
  await selectTheLast(page, 'Ser y estar, dos palabras'.length);
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await expect(saveStatusOf(page)).toHaveText('Saved');
  await openDoc(page, 'Notes');
  await link.click();
  await expect(
    page.getByText('This place is no longer in the doc'),
  ).toBeVisible();
});
