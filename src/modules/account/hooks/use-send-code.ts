import { useLocale } from 'next-intl';
import { use, useRef } from 'react';

import { authClient } from '@/lib/auth-client';
import { solveTurnstile } from '@/lib/turnstile';
import { visibleTheme } from '@/ui/apply-theme';

import { type AuthError, authErrorOf } from '../core/auth-error';
import { CaptchaSiteKeyContext } from './captcha-site-key';

export function useSendCode() {
  const siteKey = use(CaptchaSiteKeyContext);
  const language = useLocale();
  const captchaRef = useRef<HTMLDivElement>(null);

  async function sendCode(email: string): Promise<AuthError | null> {
    const code = { email, type: 'sign-in' } as const;
    if (!siteKey) {
      return authErrorOf(authClient.emailOtp.sendVerificationOtp(code));
    }
    if (!captchaRef.current) {
      throw new Error('The form that sends a code has no CaptchaSlot');
    }
    const captcha = await solveTurnstile(captchaRef.current, {
      siteKey,
      language,
      theme: visibleTheme(),
    }).catch(() => null);
    if (captcha === null) return 'captchaFailed';
    return authErrorOf(
      authClient.emailOtp.sendVerificationOtp({
        ...code,
        fetchOptions: { headers: { 'x-captcha-response': captcha } },
      }),
    );
  }

  return { sendCode, captchaRef };
}
