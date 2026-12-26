import 'server-only';

import { createHash, randomBytes } from 'node:crypto';

import type { TokenScope } from '@/lib/token-scopes';

import { answerConnectRequest } from './connect-request';
import type { Auth } from './create-auth';
import {
  type AssistantClient,
  CHATGPT,
  chatGptSignature,
} from './published-clients-testing';
import { HOST, MCP_URL } from './testing';

export const ISSUER = `http://${HOST}/api/auth`;
export const ALL_SCOPES = 'kotsu:read kotsu:write offline_access';

const AUTHORIZE_URL = `${ISSUER}/oauth2/authorize`;
const TOKEN_URL = `${ISSUER}/oauth2/token`;

type AskOptions = {
  cookie?: string;
  scope?: string;
  redirectUri?: string;
  prompt?: string;
  method?: 'GET' | 'POST';
};

export async function askToConnect(
  auth: Auth,
  client: AssistantClient,
  {
    cookie,
    scope = ALL_SCOPES,
    redirectUri = client.redirectUri,
    prompt,
    method = 'GET',
  }: AskOptions = {},
) {
  const verifier = randomBytes(32).toString('base64url');
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: client.id,
    redirect_uri: redirectUri,
    scope,
    state: 'state-of-the-assistant',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    resource: MCP_URL,
    ...(prompt && { prompt }),
  });
  const headers = new Headers({ origin: `http://${HOST}` });
  if (cookie) headers.set('cookie', cookie);
  const response = await auth.handler(
    method === 'GET'
      ? new Request(`${AUTHORIZE_URL}?${params}`, { headers })
      : new Request(AUTHORIZE_URL, { method, headers, body: params }),
  );
  const page = new URL(response.headers.get('location') ?? '/nowhere', ISSUER);
  return { response, verifier, page, query: page.search.slice(1) };
}

export function askForTokens(
  auth: Auth,
  client: AssistantClient,
  form: Record<string, string>,
) {
  return auth.handler(
    new Request(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: client.id,
        resource: MCP_URL,
        ...form,
      }),
    }),
  );
}

export function signatureOf(client: AssistantClient) {
  return client === CHATGPT ? chatGptSignature(TOKEN_URL) : {};
}

type Tokens = { access_token: string; refresh_token: string; scope: string };

export async function tokensIn(response: Response) {
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as Tokens;
}

type ConnectOptions = { cookie: string; access: TokenScope };

export async function connect(
  auth: Auth,
  client: AssistantClient,
  options: ConnectOptions,
) {
  return exchangeCode(auth, client, await allow(auth, client, options));
}

export async function allow(
  auth: Auth,
  client: AssistantClient,
  { cookie, access }: ConnectOptions,
) {
  const { query, verifier } = await askToConnect(auth, client, { cookie });
  const url = await answerConnectRequest({
    auth,
    headers: new Headers({ host: HOST, cookie }),
    query,
    access,
  });
  const code = new URL(url ?? ISSUER).searchParams.get('code') ?? '';
  return { code, verifier };
}

type AllowedCode = { code: string; verifier: string };

export async function exchangeCode(
  auth: Auth,
  client: AssistantClient,
  { code, verifier }: AllowedCode,
) {
  const response = await askForTokens(auth, client, {
    grant_type: 'authorization_code',
    code,
    redirect_uri: client.redirectUri,
    code_verifier: verifier,
    ...signatureOf(client),
  });
  return tokensIn(response);
}

export function refresh(
  auth: Auth,
  client: AssistantClient,
  refreshToken: string,
) {
  return askForTokens(auth, client, {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    ...signatureOf(client),
  });
}
