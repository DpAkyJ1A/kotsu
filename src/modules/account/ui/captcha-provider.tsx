'use client';

import type { ReactNode } from 'react';

import { CaptchaSiteKeyContext } from '../hooks/captcha-site-key';

type CaptchaProviderProps = {
  siteKey: string | undefined;
  children: ReactNode;
};

export function CaptchaProvider({ siteKey, children }: CaptchaProviderProps) {
  return (
    <CaptchaSiteKeyContext value={siteKey}>{children}</CaptchaSiteKeyContext>
  );
}
