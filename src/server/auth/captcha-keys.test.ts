import { describe, expect, test } from 'vitest';

import { captchaKeys } from './captcha-keys';

describe('captchaKeys', () => {
  test('is on when both Turnstile keys are set', () => {
    expect(
      captchaKeys({
        TURNSTILE_SITE_KEY: 'site',
        TURNSTILE_SECRET_KEY: 'secret',
      }),
    ).toEqual({ siteKey: 'site', secretKey: 'secret' });
  });

  test('is off without keys, as locally, on a preview or a self-hosted copy', () => {
    expect(captchaKeys({})).toBeUndefined();
  });
});
