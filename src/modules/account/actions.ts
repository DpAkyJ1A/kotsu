'use server';

import type { Route } from 'next';
import { refresh } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect, RedirectType } from 'next/navigation';
import type { Locale } from 'next-intl';

import { defineAction } from '@/server/actions';

import type { ConnectAnswer } from './core/connect-request';
import { PASSKEY_OFFER_COOKIE } from './core/passkey-offer-cookie';
import { LocaleInput, type SettingsPatch } from './core/settings';
import { localeCookie, settingsCookies } from './core/settings-cookies';
import { toNextPath } from './core/sign-in-paths';
import { updateSettings } from './domain/commands';
import { answerAssistant } from './domain/connect-answer';
import { changeAppAccess, disconnectApp } from './domain/connected-apps';
import {
  createToken,
  regenerateToken,
  renameToken,
  revokeToken,
} from './domain/tokens';

export async function answerPasskeyOffer(next: string) {
  (await cookies()).set(PASSKEY_OFFER_COOKIE);
  redirect(toNextPath(next), RedirectType.replace);
}

export async function answerConnectRequestAction(
  query: string,
  access: ConnectAnswer['access'],
) {
  const url = await answerAssistant(await headers(), { query, access });
  if (url) redirect(url as Route);
  refresh();
}

export async function pickVisitorLocaleAction(locale: Locale) {
  (await cookies()).set(localeCookie(LocaleInput.parse(locale)));
}

export const updateSettingsAction = defineAction(
  async (ctx, patch: SettingsPatch) => {
    const settings = await updateSettings(ctx, patch);
    const cookieStore = await cookies();
    for (const cookie of settingsCookies(settings)) cookieStore.set(cookie);
    return settings;
  },
);

export const changeAppAccessAction = defineAction(changeAppAccess);

export const disconnectAppAction = defineAction(disconnectApp);

export const createTokenAction = defineAction(createToken);

export const revokeTokenAction = defineAction(revokeToken);

export const renameTokenAction = defineAction(renameToken);

export const regenerateTokenAction = defineAction(regenerateToken);
