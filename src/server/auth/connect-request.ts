import 'server-only';

import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';

import { accessOf, scopesWithin } from '@/lib/oauth-scopes';
import type { TokenScope } from '@/lib/token-scopes';

import type { Auth } from './create-auth';
import { forgetEndedConnection } from './forget-ended-connection';

type ConnectInput = { auth: Auth; headers: Headers; query: string };

export async function findConnectRequest({
  auth,
  headers,
  query,
}: ConnectInput) {
  const request = await openRequest(auth, query);
  if (!request) return null;

  const { clientId, redirectUri, access } = request;
  const client = await auth.api.getOAuthClientPublic({
    query: { client_id: clientId },
    headers,
  });
  return {
    clientId,
    clientName: client.client_name ?? new URL(clientId).host,
    returnsTo: new URL(redirectUri).host,
    access,
  };
}

export async function answerConnectRequest({
  auth,
  headers,
  query,
  access,
}: ConnectInput & { access: TokenScope | null }) {
  const request = await openRequest(auth, query);
  if (!request) return null;

  if (access) {
    await forgetEndedConnection({ auth, headers, clientId: request.clientId });
  }
  const answer = access
    ? {
        accept: true,
        scope: scopesWithin(access, request.scopes).join(' '),
      }
    : { accept: false };
  const { url } = await auth.api.oauth2Consent({
    body: { ...answer, oauth_query: query },
    headers,
  });
  return url;
}

async function openRequest(auth: Auth, query: string) {
  const { secret } = await auth.$context;
  if (!(await verifyOAuthQueryParams(query, secret))) return null;

  const params = new URLSearchParams(query);
  const scopes = params.get('scope')?.split(' ') ?? [];
  const access = accessOf(scopes);
  if (!access) return null;
  return {
    clientId: params.get('client_id') ?? '',
    redirectUri: params.get('redirect_uri') ?? '',
    scopes,
    access,
  };
}
