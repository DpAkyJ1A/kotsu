import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { item, shelf } from '@/server/db/schema/shelves';

import { signInWithCode, test, userIdOf } from './fixtures';

const FILLER = 'Practice a little every day and the words will stay.';
const FIRST = 'Tener and venir change their stem in the past tense.';
const SECOND = 'Stems of other verbs stay as they are.';
const QUESTION = 'Which verbs change?';
const ANSWER = 'Tener: the stem becomes tuv-.';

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

function line(text: string) {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

async function seedALongDoc(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'violet', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const filler = Array.from({ length: 30 }, () => FILLER);
  const [doc] = await db
    .insert(item)
    .values({
      userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Irregular verbs',
      position: 'a0',
      plainText: [...filler, FIRST, SECOND, QUESTION, ANSWER].join('\n'),
      content: {
        type: 'doc',
        content: [
          ...filler.map(line),
          line(FIRST),
          line(SECOND),
          {
            type: 'details',
            attrs: { blockId: randomUUID() },
            content: [
              {
                type: 'detailsSummary',
                content: [{ type: 'text', text: QUESTION }],
              },
              { type: 'detailsContent', content: [line(ANSWER)] },
            ],
          },
        ],
      },
    })
    .returning({ id: item.id });
  if (!doc) throw new Error('No doc');
  return doc.id;
}

function findBarOf(page: Page) {
  return page.getByRole('search', { name: 'Find in doc' });
}

function currentMatchOf(page: Page) {
  return page.locator('[data-current-match]');
}

test('a doc found by its text in ⌘K opens at the first match, with the find panel', async ({
  page,
  db,
  visitor,
}) => {
  const docId = await seedALongDoc(db, visitor.email);

  await page.keyboard.press('ControlOrMeta+K');
  await page
    .getByRole('dialog', { name: 'Search and commands' })
    .getByRole('combobox')
    .fill('stem');
  await page.getByRole('option', { name: /Irregular verbs/ }).click();

  await expect(page).toHaveURL(`/docs/${docId}?q=stem`);
  const findBar = findBarOf(page);
  await expect(findBar.getByRole('textbox')).toHaveValue('stem');
  await expect(findBar).toContainText('1/3');
  await expect(currentMatchOf(page)).toHaveText('stem');
  await expect(currentMatchOf(page)).toBeInViewport();

  await page.keyboard.press('Enter');
  await expect(findBar).toContainText('2/3');
  await expect(currentMatchOf(page)).toHaveText('Stems');

  await findBar.getByRole('button', { name: 'Next match' }).click();
  await expect(findBar).toContainText('3/3');
  await expect(page.getByText(ANSWER)).toBeVisible();
  await expect(currentMatchOf(page)).toBeInViewport();

  await page.keyboard.press('Shift+Enter');
  await expect(findBar).toContainText('2/3');

  await findBar.getByRole('textbox').press('Escape');
  await expect(findBar).toBeHidden();
  await expect(currentMatchOf(page)).toHaveCount(0);
  await expect(page).toHaveURL(`/docs/${docId}`);
});

test('⌘F in a doc finds the selected word, counts again on an edit, and the doc menu opens the panel too', async ({
  page,
  db,
  visitor,
}) => {
  const docId = await seedALongDoc(db, visitor.email);
  await page.goto(`/docs/${docId}`);

  await page.getByText(FIRST).dblclick({ position: { x: 5, y: 5 } });
  await page.keyboard.press('ControlOrMeta+F');

  const findBar = findBarOf(page);
  const field = findBar.getByRole('textbox');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Tener');
  await expect(findBar).toContainText('1/2');

  await page.getByText(SECOND).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Tener');
  await expect(findBar).toContainText('1/3');

  await field.fill('tense');
  await page.keyboard.press('ControlOrMeta+F');
  await expect(field).toHaveValue('tense');

  await findBar.getByRole('button', { name: 'Close find' }).click();
  await expect(findBar).toBeHidden();

  await page
    .locator('[data-slot=doc-bar]')
    .getByRole('button', { name: 'Options for Irregular verbs' })
    .click();
  await page.getByRole('menuitem', { name: 'Find in doc' }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('tense');
});
