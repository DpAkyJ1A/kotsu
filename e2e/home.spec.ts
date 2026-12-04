import { expect, test } from '@playwright/test';

test.use({ locale: 'en-US' });

test(
  'the home page shows a visitor what Kotsu is, with the way in',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL('/');
    await expect(page).toHaveTitle('Kotsu');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Practise anything, every day.',
    );

    await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/sign-in');
  },
);
