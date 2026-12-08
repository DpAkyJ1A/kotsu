import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { expect, type Page } from '@playwright/test';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { markdownToDoc } from '@/modules/docs/core/markdown/markdown-to-doc';
import { item, shelf } from '@/server/db/schema/shelves';

import { signInWithCode, test, userIdOf } from './fixtures';

const PHONE = { width: 390, height: 844 };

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

function markdownWith(verbsAddress: string) {
  return [
    '## When to use **ser**',
    '',
    `Ser is for what something _is_. See [the verb tables](${verbsAddress}).`,
    '',
    '- [x] Read the rules',
    '- [ ] Ten sentences a day',
    '',
    '<details>',
    '<summary>Estoy cansado or soy cansado?</summary>',
    '',
    '**Estoy cansado** — a state, so _estar_.',
    '',
    '</details>',
    '',
  ].join('\n');
}

async function seedDocs(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'violet', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const [verbs] = await db
    .insert(item)
    .values({
      userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Verbs',
      position: 'a1',
    })
    .returning({ id: item.id });
  if (!verbs) throw new Error('No verbs doc');
  const [serVsEstar] = await db
    .insert(item)
    .values({
      userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Ser vs estar',
      position: 'a0',
      content: markdownToDoc(markdownWith(`/docs/${verbs.id}`), {
        newId: randomUUID,
      }),
    })
    .returning({ id: item.id });
  if (!serVsEstar) throw new Error('No doc');
  return { docId: serVsEstar.id, verbsId: verbs.id };
}

async function openTheDoc(page: Page, db: NodePgDatabase, email: string) {
  const { docId, verbsId } = await seedDocs(db, email);
  await page.goto(`/docs/${docId}`);
  await expect(bodyOf(page)).toBeVisible();
  return {
    verbsId,
    expected: markdownWith(`${new URL(page.url()).origin}/docs/${verbsId}`),
  };
}

function bodyOf(page: Page) {
  return page.getByRole('textbox', { name: 'Doc text' });
}

function sourceOf(page: Page) {
  return page.getByRole('region', { name: 'Doc as Markdown' });
}

function toggleOf(page: Page) {
  return page.getByRole('button', { name: 'Show as Markdown' });
}

function barOf(page: Page) {
  return page.locator('[data-slot=doc-bar]');
}

function menuOf(page: Page) {
  return barOf(page).getByRole('button', { name: 'Options for Ser vs estar' });
}

test('the Markdown button shows the doc as read-only Markdown and back', async ({
  page,
  db,
  visitor,
}) => {
  const { expected } = await openTheDoc(page, db, visitor.email);
  await expect(page.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Outline' })).toBeVisible();

  await toggleOf(page).click();

  await expect(toggleOf(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(sourceOf(page)).toBeVisible();
  expect(await sourceOf(page).textContent()).toBe(expected);
  await expect(bodyOf(page)).toBeHidden();
  await expect(page.getByRole('toolbar', { name: 'Formatting' })).toBeHidden();
  await expect(barOf(page)).toContainText('Markdown · read-only');
  await expect(page.getByRole('navigation', { name: 'Outline' })).toBeHidden();

  await toggleOf(page).click();

  await expect(toggleOf(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(sourceOf(page)).toBeHidden();
  await expect(bodyOf(page)).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
});

test('Copy as Markdown in the doc menu puts the doc’s Markdown on the clipboard', async ({
  page,
  context,
  db,
  visitor,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { expected } = await openTheDoc(page, db, visitor.email);

  await menuOf(page).click();
  await page.getByRole('menuitem', { name: 'Copy as Markdown' }).click();

  await expect(page.getByText('Markdown copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    expected,
  );
});

test('Markdown copied from one doc and pasted into another becomes the same blocks, ⌘Z gives back the text', async ({
  page,
  context,
  db,
  visitor,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { verbsId } = await openTheDoc(page, db, visitor.email);
  await menuOf(page).click();
  await page.getByRole('menuitem', { name: 'Copy as Markdown' }).click();
  await expect(page.getByText('Markdown copied')).toBeVisible();
  await page.goto(`/docs/${verbsId}`);
  await bodyOf(page).click();

  await page.keyboard.press('ControlOrMeta+V');

  await expectTheBlocksOf(page, verbsId);

  await page.keyboard.press('ControlOrMeta+Z');

  await expect(bodyOf(page).getByText('## When to use **ser**')).toBeVisible();
  await expect(bodyOf(page).getByRole('heading')).toHaveCount(0);

  await page.keyboard.press('ControlOrMeta+Shift+Z');
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Saved');
  await page.reload();

  await expectTheBlocksOf(page, verbsId);
});

async function expectTheBlocksOf(page: Page, verbsId: string) {
  const body = bodyOf(page);
  await expect(
    body.getByRole('heading', { level: 2, name: 'When to use ser' }),
  ).toBeVisible();
  await expect(
    body.getByRole('link', { name: 'the verb tables' }),
  ).toHaveAttribute('href', `/docs/${verbsId}`);
  await expect(body.getByRole('checkbox')).toHaveCount(2);
  await expect(body.getByText('Estoy cansado or soy cansado?')).toBeVisible();
}

test('Download .md in the Markdown bar saves the doc under its title', async ({
  page,
  db,
  visitor,
}) => {
  const { expected } = await openTheDoc(page, db, visitor.email);
  await toggleOf(page).click();

  const downloading = page.waitForEvent('download');
  await barOf(page).getByRole('button', { name: 'Download .md' }).click();
  const download = await downloading;

  expect(download.suggestedFilename()).toBe('Ser vs estar.md');
  expect(await readFile(await download.path(), 'utf8')).toBe(expected);
});

test('⌘K switches the view, and ⌘F is left to the browser in Markdown', async ({
  page,
  db,
  visitor,
}) => {
  await openTheDoc(page, db, visitor.email);
  const palette = page.getByRole('dialog', { name: 'Search and commands' });

  await page.keyboard.press('ControlOrMeta+K');
  await palette.getByRole('combobox').fill('markdown');
  await palette.getByRole('option', { name: 'Show as Markdown' }).click();

  await expect(sourceOf(page)).toBeVisible();
  await page.keyboard.press('ControlOrMeta+F');
  await expect(page.getByRole('search', { name: 'Find in doc' })).toBeHidden();

  await page.keyboard.press('ControlOrMeta+K');
  await palette.getByRole('combobox').fill('text');
  await palette.getByRole('option', { name: 'Show as text' }).click();

  await expect(bodyOf(page)).toBeVisible();
});

test('Find in doc from the menu goes back to the text', async ({
  page,
  db,
  visitor,
}) => {
  await openTheDoc(page, db, visitor.email);
  await toggleOf(page).click();
  await expect(sourceOf(page)).toBeVisible();

  await menuOf(page).click();
  await page.getByRole('menuitem', { name: 'Find in doc' }).click();

  await expect(page.getByRole('search', { name: 'Find in doc' })).toBeVisible();
  await expect(bodyOf(page)).toBeVisible();
  await expect(toggleOf(page)).toHaveAttribute('aria-pressed', 'false');
});

test('on a phone the button and the bar fit, the buttons as icons', async ({
  page,
  db,
  visitor,
}) => {
  await page.setViewportSize(PHONE);
  await openTheDoc(page, db, visitor.email);

  await toggleOf(page).click();

  await expect(sourceOf(page)).toBeVisible();
  const copy = barOf(page).getByRole('button', { name: 'Copy' });
  await expect(copy).toBeInViewport();
  await expect(
    barOf(page).getByRole('button', { name: 'Download .md' }),
  ).toBeInViewport();
  expect((await copy.boundingBox())?.width).toBeLessThan(40);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test('an empty doc offers nothing to copy', async ({ page, db, visitor }) => {
  const { verbsId } = await seedDocs(db, visitor.email);
  await page.goto(`/docs/${verbsId}`);
  await expect(bodyOf(page)).toBeVisible();

  await toggleOf(page).click();

  await expect(page.getByText('Empty doc')).toBeVisible();
  await expect(
    barOf(page).getByRole('button', { name: 'Copy' }),
  ).toBeDisabled();
  await expect(
    barOf(page).getByRole('button', { name: 'Download .md' }),
  ).toBeDisabled();
});
