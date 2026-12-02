import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { userSettings } from '@/server/db/schema/settings';

import { actionAnswered, signInWithCode, test, userIdOf } from './fixtures';

test.use({ locale: 'en-US', timezoneId: 'Europe/Madrid' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

const TEMPLATES = [
  'Learn a language',
  'Study a course',
  'Job search & growth',
  'Start blank',
];

function templatesOf(page: Page) {
  return page.getByRole('radiogroup', { name: 'Pick a starting point' });
}

async function pickTemplate(page: Page, template: string) {
  await templatesOf(page).getByRole('radio', { name: template }).click();
  const answered = actionAnswered(page);
  await page.getByRole('button', { name: 'Continue' }).click();
  await answered;
}

async function pickLanguage(page: Page, language: string) {
  await page.getByRole('button', { name: /^(Language|Язык) / }).click();
  await page.getByRole('menuitemradio', { name: language }).click();
}

test.describe('a new account', () => {
  test.use({ onboarded: false });

  test('picks a template after signing in and gets its shelves', async ({
    page,
    visitor,
    db,
  }) => {
    await signInWithCode(page, visitor);

    await expect(page).toHaveURL('/onboarding');
    const templates = templatesOf(page).getByRole('radio');
    await expect(templates).toHaveCount(TEMPLATES.length);
    for (const [index, name] of TEMPLATES.entries()) {
      await expect(templates.nth(index)).toHaveAccessibleName(name);
    }
    await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await expect(
      templatesOf(page).getByRole('radio', { name: 'Job search & growth' }),
    ).toHaveAccessibleDescription(/4 docs · \d+ cards$/);

    await pickTemplate(page, 'Job search & growth');

    await expect(page).toHaveURL('/calendar');
    await page.goto('/shelves');
    await expect(
      page.getByRole('main').getByRole('listitem').getByRole('link'),
    ).toHaveText(['Job search', 'Interview prep', 'English', 'Projects']);
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, await userIdOf(db, visitor.email)));
    expect(settings?.timezone).toBe('Europe/Madrid');
  });

  test('the job search template comes with an English Q&A to practise', async ({
    page,
    visitor,
  }) => {
    await signInWithCode(page, visitor);
    await pickTemplate(page, 'Job search & growth');

    await page.goto('/shelves');
    await page.getByRole('main').getByRole('link', { name: 'English' }).click();
    await page.getByRole('link', { name: 'Behavioral questions' }).click();

    await expect(page.getByText('Tell me about yourself.')).toBeVisible();
  });

  test('goes on to the page it asked for', async ({ page, visitor }) => {
    await page.goto('/practice');
    await page.getByLabel('Email').fill(visitor.email);
    await page.getByRole('button', { name: 'Send code' }).click();
    await expect(
      page.getByRole('heading', { name: 'Check your email' }),
    ).toBeVisible();
    await page.getByLabel('Code').fill(await visitor.readCode());
    await expect(page).toHaveURL('/onboarding?next=%2Fpractice');

    await pickTemplate(page, 'Start blank');

    await expect(page).toHaveURL('/practice');
  });
});

test.describe('a new account that reads Russian', () => {
  test.use({ onboarded: false });

  test('switches the language before picking, and the template follows it', async ({
    page,
    visitor,
  }) => {
    await signInWithCode(page, visitor);
    await expect(
      templatesOf(page).getByRole('radio', { name: 'Learn a language' }),
    ).toBeVisible();

    await pickLanguage(page, 'Русский');

    await expect(
      page.getByRole('heading', { name: 'С чего начнём?' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Язык Русский' }),
    ).toBeVisible();
    await page
      .getByRole('radiogroup', { name: 'С чего начнём?' })
      .getByRole('radio', { name: 'Учить язык' })
      .click();
    const answered = actionAnswered(page);
    await page.getByRole('button', { name: 'Продолжить' }).click();
    await answered;

    await page.goto('/shelves');
    await page.getByRole('main').getByRole('link', { name: 'Слова' }).click();
    await page.getByRole('link', { name: 'Слова A1 · 1' }).click();
    await expect(page.getByText(/^Испанские слова уровня A1/)).toBeVisible();
  });

  test('keeps the language picked on the sign-in page', async ({
    page,
    visitor,
  }) => {
    await page.goto('/sign-in');
    await pickLanguage(page, 'Русский');
    await expect(
      page.getByRole('heading', { name: 'Вход в Kotsu' }),
    ).toBeVisible();

    await page.getByLabel('Почта').fill(visitor.email);
    await page.getByRole('button', { name: 'Получить код' }).click();
    await expect(
      page.getByRole('heading', { name: 'Код отправлен' }),
    ).toBeVisible();
    await page.getByLabel('Код').fill(await visitor.readCode());

    await expect(page).toHaveURL('/onboarding');
    await expect(
      page.getByRole('heading', { name: 'С чего начнём?' }),
    ).toBeVisible();
  });
});

test('an onboarded account skips the picker', async ({ page, visitor }) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');

  await page.goto('/onboarding?next=%2Fclock');

  await expect(page).toHaveURL('/clock');
});
