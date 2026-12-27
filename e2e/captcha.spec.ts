import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { verification } from '@/server/db/schema/auth';

import { test, WITH_CAPTCHA_URL } from './fixtures';

const TURNSTILE = 'https://challenges.cloudflare.com/**';

test.use({ locale: 'en-US', baseURL: WITH_CAPTCHA_URL });

async function askForCode(page: Page, email: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
}

function codesFor(db: NodePgDatabase, email: string) {
  return db
    .select({ id: verification.id })
    .from(verification)
    .where(eq(verification.identifier, `sign-in-otp-${email}`));
}

test('a passed captcha sends the code', async ({ page, visitor }) => {
  await askForCode(page, visitor.email);

  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  expect(await visitor.readCode()).toMatch(/^\d{6}$/);
});

test('a blocked captcha sends no code and says what to do', async ({
  page,
  visitor,
  db,
}) => {
  await page.route(TURNSTILE, (route) => route.abort());

  await askForCode(page, visitor.email);

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    "The bot check didn't go through. Turn off your ad blocker and try again, or sign in with Google or a passkey.",
  );
  await expect(page).toHaveURL('/sign-in');
  expect(await codesFor(db, visitor.email)).toEqual([]);
});

test('a request that skips the captcha sends no code', async ({
  page,
  visitor,
  db,
}) => {
  await page.goto('/sign-in');

  const answer = await page.evaluate(async (email) => {
    const response = await fetch('/api/auth/email-otp/send-verification-otp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, type: 'sign-in' }),
    });
    return {
      status: response.status,
      body: (await response.json()) as unknown,
    };
  }, visitor.email);

  expect(answer).toMatchObject({
    status: 400,
    body: { code: 'MISSING_RESPONSE' },
  });
  expect(await codesFor(db, visitor.email)).toEqual([]);
});
