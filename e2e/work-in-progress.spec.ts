import { expect, type Locator, type Page } from '@playwright/test';

import { signInWithCode, test } from './fixtures';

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

function meadowOf(page: Page) {
  return page.locator('[data-slot="work-in-progress"] > svg');
}

function beeOf(page: Page) {
  return meadowOf(page).locator('svg');
}

async function middleOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Not on the screen');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function runningAnimationsOnTheMeadow(page: Page) {
  return meadowOf(page).evaluate(
    (meadow) =>
      meadow
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === 'running').length,
  );
}

test('the calendar and the clock say what they will hold while they are built', async ({
  page,
}) => {
  await expect(
    page.getByRole('heading', { name: 'Calendar is still being built' }),
  ).toBeVisible();
  await expect(page.getByText('Your year as a heatmap')).toBeVisible();

  await page.goto('/clock');
  await expect(
    page.getByRole('heading', { name: 'Clock is still being built' }),
  ).toBeVisible();
  await expect(page.getByText('Start right from an event')).toBeVisible();
});

test('the bee flies from flower to flower', async ({ page }) => {
  const start = await middleOf(beeOf(page));

  await expect
    .poll(async () => Math.abs((await middleOf(beeOf(page))).x - start.x), {
      timeout: 5_000,
    })
    .toBeGreaterThan(20);
});

test('the bee sits still on the middle flower with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();

  await expect(
    page.getByRole('heading', { name: 'Calendar is still being built' }),
  ).toBeVisible();
  expect(await runningAnimationsOnTheMeadow(page)).toBe(0);
  const bee = await middleOf(beeOf(page));
  const meadow = await middleOf(meadowOf(page));
  expect(Math.abs(bee.x - meadow.x)).toBeLessThan(4);
});
