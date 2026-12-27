import 'server-only';

import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2';
import { passkey } from '@better-auth/passkey';
import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { captcha, emailOTP } from 'better-auth/plugins';

import { signInPath } from '@/lib/sign-in-path';
import type { Db } from '@/server/db/client';
import * as authSchema from '@/server/db/schema/auth';
import * as oauthSchema from '@/server/db/schema/oauth';

import type { CaptchaKeys } from './captcha-keys';
import { codeDelivery } from './code-delivery';
import { deleteExpiredOAuthRows } from './delete-expired-oauth-rows';
import { deleteExpiredSignInRows } from './delete-expired-sign-in-rows';
import type { Deployment } from './deployment';
import type { GoogleClient } from './google-client';
import { limitSignInCodes } from './limit-sign-in-codes';
import {
  oauthServer,
  type OAuthServerDeps,
  UNUSED_OAUTH_PATHS,
} from './oauth-server';
import { passkeyName } from './passkey-name';
import { SEND_CODE_PATH } from './send-code-path';
import type { SendSignInCode } from './send-sign-in-code';

const CODE_LIFETIME_MINUTES = 5;

const UNUSED_EMAIL_OTP_PATHS = [
  '/email-otp/check-verification-otp',
  '/email-otp/verify-email',
  '/email-otp/request-password-reset',
  '/forget-password/email-otp',
  '/email-otp/reset-password',
  '/email-otp/request-email-change',
  '/email-otp/change-email',
];

type AuthDeps = OAuthServerDeps & {
  db: Db;
  secret: string;
  sendSignInCode: SendSignInCode;
  deployment: Deployment;
  google: GoogleClient | undefined;
  captchaKeys: CaptchaKeys | undefined;
};

export function createAuth({
  db,
  secret,
  sendSignInCode,
  deployment,
  google,
  captchaKeys,
  mcpUrl,
  fetchClientMetadata,
}: AuthDeps) {
  const { deliver, reportFailure } = codeDelivery(sendSignInCode);

  return betterAuth({
    secret,
    baseURL: deployment.baseURL,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { ...authSchema, ...oauthSchema },
    }),
    advanced: {
      disableOriginCheck: false,
      database: { generateId: 'uuid' },
      ipAddress: { trustedProxies: deployment.trustedProxies },
    },
    rateLimit: { enabled: true, storage: 'database' },
    disabledPaths: [...UNUSED_EMAIL_OTP_PATHS, ...UNUSED_OAUTH_PATHS],
    onAPIError: { errorURL: signInPath(null) },
    hooks: { before: limitSignInCodes(db), after: reportFailure },
    socialProviders: google
      ? { google: { ...google, prompt: 'select_account' } }
      : {},
    account: {
      encryptOAuthTokens: true,
      accountLinking: { allowUnlinkingAll: true },
    },
    databaseHooks: {
      user: {
        create: { before: (newUser) => Promise.resolve(newUser.emailVerified) },
      },
      session: {
        create: {
          after: () => deleteExpiredRows(db, new Date()),
        },
      },
    },
    plugins: [
      ...captchaOnCodes(captchaKeys),
      emailOTP({
        expiresIn: CODE_LIFETIME_MINUTES * 60,
        storeOTP: 'encrypted',
        sendVerificationOTP: async ({ email, otp, type }, ctx) => {
          if (type !== 'sign-in') return;
          await deliver(
            { email, otp, minutesValid: CODE_LIFETIME_MINUTES },
            ctx?.request,
          );
        },
      }),
      passkey({
        rpID: deployment.rpID,
        rpName: 'Kotsu',
        registration: {
          afterVerification: ({ ctx, verification }) => {
            const name = passkeyName({
              aaguid: verification.registrationInfo?.aaguid,
              userAgent: ctx.headers?.get('user-agent'),
            });
            return name === undefined ? undefined : { name };
          },
        },
      }),
      ...oauthServer({ mcpUrl, fetchClientMetadata }),
      nextCookies(),
    ],
  });
}

function captchaOnCodes(keys: CaptchaKeys | undefined) {
  if (!keys) return [];
  return [
    captcha({
      provider: 'cloudflare-turnstile',
      secretKey: keys.secretKey,
      endpoints: [SEND_CODE_PATH],
    }),
  ];
}

async function deleteExpiredRows(db: Db, now: Date) {
  try {
    await deleteExpiredSignInRows(db, now);
    await deleteExpiredOAuthRows(db, now);
  } catch (error) {
    console.error(error);
  }
}

export type Auth = ReturnType<typeof createAuth>;
