import 'server-only';

import { cimd } from '@better-auth/cimd';
import {
  type ClientMetadataResourceFetch,
  oauthProvider,
} from '@better-auth/oauth-provider';

import { MCP_SCOPES } from '@/lib/oauth-scopes';

import { alwaysAsk } from './always-ask';
import {
  ACCESS_TOKEN_START,
  hashOAuthToken,
  REFRESH_TOKEN_START,
} from './oauth-token';
import { isTrustedClient } from './trusted-clients';

const CONNECT_PAGE = '/connect';
const SCOPES = [...MCP_SCOPES, 'offline_access'];
const LOST_REFRESH_RETRY_SECONDS = 30;
const TOKEN_REQUESTS_PER_MINUTE_FROM_ONE_ADDRESS = 300;

export const UNUSED_OAUTH_PATHS = [
  '/admin/oauth2/create-client',
  '/admin/oauth2/update-client',
  '/admin/oauth2/resources',
  '/oauth2/create-client',
  '/oauth2/get-client',
  '/oauth2/get-clients',
  '/oauth2/public-client',
  '/oauth2/public-client-prelogin',
  '/oauth2/update-client',
  '/oauth2/delete-client',
  '/oauth2/client/rotate-secret',
  '/oauth2/client/rotate-keys',
  '/oauth2/register',
  '/oauth2/get-consent',
  '/oauth2/get-consents',
  '/oauth2/update-consent',
  '/oauth2/delete-consent',
  '/oauth2/consent',
  '/oauth2/continue',
  '/oauth2/userinfo',
  '/oauth2/end-session',
  '/oauth2/end-session/confirm',
];

export type OAuthServerDeps = {
  mcpUrl: string;
  fetchClientMetadata: ClientMetadataResourceFetch;
};

export function oauthServer({ mcpUrl, fetchClientMetadata }: OAuthServerDeps) {
  return [
    oauthProvider({
      loginPage: CONNECT_PAGE,
      consentPage: CONNECT_PAGE,
      scopes: SCOPES,
      grantTypes: ['authorization_code', 'refresh_token'],
      resources: [
        { identifier: mcpUrl, name: 'Kotsu MCP', allowedScopes: SCOPES },
      ],
      resourceSeedMode: 'merge',
      clientRegistrationDefaultResources: [mcpUrl],
      disableJwtPlugin: true,
      prefix: {
        opaqueAccessToken: ACCESS_TOKEN_START,
        refreshToken: REFRESH_TOKEN_START,
      },
      storeTokens: { hash: (token) => Promise.resolve(hashOAuthToken(token)) },
      refreshTokenReuseInterval: LOST_REFRESH_RETRY_SECONDS,
      rateLimit: {
        token: { window: 60, max: TOKEN_REQUESTS_PER_MINUTE_FROM_ONE_ADDRESS },
      },
    }),
    alwaysAsk(),
    cimd({
      fetchClientMetadataResource: fetchClientMetadata,
      metadataProfile: 'mcp-2026-07-28',
      isMetadataDocumentUrlAllowed: isTrustedClient,
    }),
  ] as const;
}
