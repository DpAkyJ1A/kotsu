import 'server-only';

import { cookies, headers } from 'next/headers';
import { cache } from 'react';

import { auth, hasGoogleSignIn } from '@/server/auth/auth';
import { findConnectRequest } from '@/server/auth/connect-request';
import { getCtx } from '@/server/ctx/get-ctx';

import type { GoogleLink } from './core/google-link';
import { PASSKEY_OFFER_COOKIE } from './core/passkey-offer-cookie';
import { toSettingsDto } from './domain/dto';
import { findAccount, findGoogleLink } from './domain/queries';

export const loadAccount = cache(async () => findAccount(await getCtx()));

export const loadSettings = cache(async () =>
  toSettingsDto((await getCtx()).settings),
);

export const loadGoogleLink = cache(async (): Promise<GoogleLink> =>
  hasGoogleSignIn ? findGoogleLink(await getCtx()) : { status: 'off' },
);

export async function loadConnectRequest(query: string) {
  return findConnectRequest({ auth, headers: await headers(), query });
}

export async function isPasskeyOfferAnswered() {
  return (await cookies()).has(PASSKEY_OFFER_COOKIE.name);
}
