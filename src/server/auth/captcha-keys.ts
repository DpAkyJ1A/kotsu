import 'server-only';

import type { Env } from '@/server/env';

export type CaptchaKeys = { siteKey: string; secretKey: string };

type CaptchaEnv = Pick<Env, 'TURNSTILE_SITE_KEY' | 'TURNSTILE_SECRET_KEY'>;

export function captchaKeys({
  TURNSTILE_SITE_KEY,
  TURNSTILE_SECRET_KEY,
}: CaptchaEnv): CaptchaKeys | undefined {
  if (!TURNSTILE_SITE_KEY || !TURNSTILE_SECRET_KEY) return undefined;
  return { siteKey: TURNSTILE_SITE_KEY, secretKey: TURNSTILE_SECRET_KEY };
}
