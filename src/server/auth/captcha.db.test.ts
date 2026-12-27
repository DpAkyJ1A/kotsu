import { afterEach, describe, expect, vi } from 'vitest';

import {
  createTestAuth,
  EMAIL,
  enterCode,
  post,
  requestCode,
} from '@/server/auth/testing';
import type { Db } from '@/server/db/client';
import { signInCodeCount, verification } from '@/server/db/schema/auth';
import { dbTest as test } from '@/server/db/testing';

const CAPTCHA_KEYS = { siteKey: 'site-key', secretKey: 'secret-key' };
const SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function createGuardedAuth(db: Db) {
  return createTestAuth(db, {}, { captchaKeys: CAPTCHA_KEYS });
}

function turnstileAnswersWith(answer: object) {
  const checks: unknown[] = [];
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      if (request.url !== SITEVERIFY_URL) {
        throw new Error(`Unexpected request to ${request.url}`);
      }
      checks.push(await request.json());
      return Response.json(answer);
    },
  );
  return checks;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the captcha on sending a code', () => {
  test('a solved captcha sends the code', async ({ db }) => {
    const { auth, sentCodes } = createGuardedAuth(db);
    const checks = turnstileAnswersWith({ success: true });

    const response = await requestCode(auth, { captcha: 'solved' });

    expect(response.status).toBe(200);
    expect(sentCodes).toHaveLength(1);
    expect(checks).toEqual([
      expect.objectContaining({ secret: 'secret-key', response: 'solved' }),
    ]);
  });

  test('without a captcha no code is made, sent or counted for the address', async ({
    db,
  }) => {
    const { auth, sentCodes } = createGuardedAuth(db);

    const response = await requestCode(auth);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'MISSING_RESPONSE' });
    expect(sentCodes).toEqual([]);
    expect(await db.select().from(verification)).toEqual([]);
    expect(await db.select().from(signInCodeCount)).toEqual([]);
  });

  test('a captcha Turnstile refuses sends no code', async ({ db }) => {
    const { auth, sentCodes } = createGuardedAuth(db);
    turnstileAnswersWith({
      success: false,
      'error-codes': ['timeout-or-duplicate'],
    });

    const response = await requestCode(auth, { captcha: 'spent' });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'VERIFICATION_FAILED',
    });
    expect(sentCodes).toEqual([]);
  });

  test.for([
    '/email-otp/send-verification-otp/',
    '//email-otp//send-verification-otp',
    '/email-otp/send-verification%2Dotp',
    '/email-otp/%73end-verification-otp',
    '/email-otp/Send-Verification-Otp',
  ])(
    'the path written as %s is no way around the captcha',
    async (path, { db }) => {
      const { auth, sentCodes } = createGuardedAuth(db);

      const response = await post(auth, {
        path,
        body: { email: EMAIL, type: 'sign-in' },
      });

      expect(response.ok).toBe(false);
      expect(sentCodes).toEqual([]);
    },
  );

  test('while Cloudflare is down no code is sent', async ({ db }) => {
    const { auth, sentCodes } = createGuardedAuth(db);
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));

    const response = await requestCode(auth, { captcha: 'solved' });

    expect(response.status).toBe(500);
    expect(sentCodes).toEqual([]);
  });

  test('entering a code asks for no captcha', async ({ db }) => {
    const { auth, sentCodes } = createGuardedAuth(db);
    turnstileAnswersWith({ success: true });
    await requestCode(auth, { captcha: 'solved' });

    const response = await enterCode(auth, sentCodes.at(-1));

    expect(response.status).toBe(200);
  });
});
