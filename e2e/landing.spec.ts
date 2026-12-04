import { expect, type Locator, type Page } from '@playwright/test';

import { signInWithCode, test } from './fixtures';

const REPOSITORY_URL = 'https://github.com/DpAkyJ1A/kotsu';

function pieceOf(page: Page, feature: string) {
  return page.locator(`[data-slot="desk-piece"][data-feature="${feature}"]`);
}

async function topLeftOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Not on the screen');
  return { x: box.x, y: box.y };
}

test.describe('with the browser in English', () => {
  test.use({ locale: 'en-US' });

  test('says what works today, what is being built and what comes next', async ({
    page,
  }) => {
    await page.goto('/');

    const features = page.getByRole('list').filter({ hasText: 'Docs & cards' });
    await expect(features.getByRole('listitem')).toHaveText([
      'Docs & cards: Ready',
      'Practice: Ready',
      'Search: Ready',
      'AI assistant: Building now',
      'Calendar: Next',
      'Focus clock: Next',
      'Sheets: Next',
    ]);
  });

  test('links to the code on GitHub', async ({ page }) => {
    await page.goto('/');

    await expect(
      page.getByRole('link', { name: 'Open source on GitHub' }),
    ).toHaveAttribute('href', REPOSITORY_URL);
    await expect(page.getByText('free and open source')).toBeVisible();
  });

  test('a piece can be picked up and put down elsewhere on the desk', async ({
    page,
    isMobile,
  }) => {
    test.skip(
      isMobile,
      'The drag is driven by a mouse; on a phone an up-and-down swipe scrolls the page instead',
    );
    await page.goto('/');
    const doc = pieceOf(page, 'docs');
    const before = await topLeftOf(doc);

    await page.mouse.move(before.x + 120, before.y + 80);
    await page.mouse.down();
    await page.mouse.move(before.x + 220, before.y + 160, { steps: 8 });
    await page.mouse.up();

    const after = await topLeftOf(doc);
    expect(after.x - before.x).toBeCloseTo(100, -1);
    expect(after.y - before.y).toBeCloseTo(80, -1);
  });

  test('a tap on the doc folds its card, and another opens it again', async ({
    page,
  }) => {
    await page.goto('/');
    const doc = pieceOf(page, 'docs');
    const answer = doc.getByText('ser for what it is, estar for how');
    await expect(answer).toBeVisible();

    await doc.getByText('Irregular verbs').click();
    await expect(answer).toBeHidden();

    await doc.getByText('Irregular verbs').click();
    await expect(answer).toBeVisible();
  });

  test('sends someone signed in straight to the calendar', async ({
    page,
    visitor,
    browserName,
    baseURL,
  }) => {
    test.skip(
      browserName === 'webkit' && baseURL?.startsWith('http://') === true,
      'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
    );
    await signInWithCode(page, visitor);
    await expect(page).toHaveURL('/calendar');

    await page.goto('/');

    await expect(page).toHaveURL('/calendar');
  });
});

test.describe('with the browser in Russian', () => {
  test.use({ locale: 'ru-RU' });

  test('speaks Russian, the pieces on the desk too', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Тренируй что угодно, каждый день.',
    );
    await expect(pieceOf(page, 'docs')).toContainText('Неправильные глаголы');
    await expect(page.getByText('бесплатно, открытый код')).toBeVisible();
  });
});
