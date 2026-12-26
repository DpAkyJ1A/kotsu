import { describe, expect } from 'vitest';

import type { Db } from '@/server/db/client';
import {
  oauthAccessToken,
  oauthClient,
  oauthClientAssertion,
  oauthRefreshToken,
} from '@/server/db/schema/oauth';
import { dbTest as test } from '@/server/db/testing';

import { answerConnectRequest, findConnectRequest } from './connect-request';
import type { Auth } from './create-auth';
import {
  ALL_SCOPES,
  askForTokens,
  askToConnect,
  connect,
  ISSUER,
  signatureOf,
  tokensIn,
} from './oauth-testing';
import {
  type AssistantClient,
  CHATGPT,
  CLAUDE,
  CLAUDE_CODE,
  IMPOSTOR,
} from './published-clients-testing';
import { createTestAuth, HOST, signIn } from './testing';

const DAY_MS = 24 * 60 * 60 * 1000;

async function signedIn(db: Db) {
  const { auth, sentCodes } = createTestAuth(db);
  const cookie = await signIn(auth, sentCodes);
  const headers = new Headers({ host: HOST, cookie });
  return { auth, sentCodes, cookie, headers };
}

function refresh(auth: Auth, client: AssistantClient, refreshToken: string) {
  return askForTokens(auth, client, {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    ...signatureOf(client),
  });
}

function oauthPathsOf(auth: Auth) {
  const paths = Object.values(auth.api).flatMap((endpoint) =>
    'path' in endpoint && typeof endpoint.path === 'string'
      ? [endpoint.path]
      : [],
  );
  return [...new Set(paths.filter((path) => path.includes('/oauth2/')))];
}

async function isOpen(auth: Auth, path: string, cookie: string) {
  const url = `${ISSUER}${path.replace(/:\w+/g, 'any')}`;
  const headers = {
    cookie,
    origin: `http://${HOST}`,
    'content-type': 'application/json',
  };
  for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
    const body = method === 'GET' ? null : '{}';
    const { status } = await auth.handler(
      new Request(url, { method, headers, body }),
    );
    if (status !== 404) return true;
  }
  return false;
}

describe('the OAuth server', () => {
  test('its metadata offers what Claude and ChatGPT need: client documents, no secret or a signed key, S256', async ({
    db,
  }) => {
    const { auth } = createTestAuth(db);

    const response = await auth.handler(
      new Request(
        `http://${HOST}/.well-known/oauth-authorization-server/api/auth`,
      ),
    );

    expect(await response.json()).toMatchObject({
      issuer: ISSUER,
      client_id_metadata_document_supported: true,
      authorization_response_iss_parameter_supported: true,
      code_challenge_methods_supported: ['S256'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: expect.arrayContaining([
        'none',
        'private_key_jwt',
      ]) as string[],
    });
  });

  test('opens only the paths an assistant uses, so a signed-in user cannot register a client past the trusted list', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);

    const open = [];
    for (const path of oauthPathsOf(auth)) {
      if (await isOpen(auth, path, cookie)) open.push(path);
    }

    expect(open.sort()).toEqual([
      '/oauth2/authorize',
      '/oauth2/introspect',
      '/oauth2/revoke',
      '/oauth2/token',
    ]);
  });
});

describe('asking to connect', () => {
  test('a visitor and a signed-in user both land on the connect page', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);

    const visitor = await askToConnect(auth, CLAUDE);
    const user = await askToConnect(auth, CLAUDE, { cookie });

    expect(visitor.page.pathname).toBe('/connect');
    expect(user.page.pathname).toBe('/connect');
  });

  test('the page a visitor got still works once they have signed in', async ({
    db,
  }) => {
    const { auth, sentCodes } = createTestAuth(db);
    const { query } = await askToConnect(auth, CLAUDE);
    const cookie = await signIn(auth, sentCodes);

    const url = await answerConnectRequest({
      auth,
      headers: new Headers({ host: HOST, cookie }),
      query,
      access: 'read',
    });

    expect(url).toMatch(
      /^https:\/\/claude\.ai\/api\/mcp\/auth_callback\?code=/,
    );
  });

  test('a client that publishes a proper document and calls itself Claude is refused when it is not on the trusted list', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);

    const { response } = await askToConnect(auth, IMPOSTOR, { cookie });

    expect(response.status).toBe(400);
    expect(await db.$count(oauthClient)).toBe(0);
  });

  test('a trusted client cannot have the answer sent to an address it has not published', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);

    const { page } = await askToConnect(auth, CLAUDE, {
      cookie,
      redirectUri: IMPOSTOR.redirectUri,
    });

    expect(page.host).toBe(HOST);
    expect(page.pathname).not.toBe('/connect');
  });

  test.for([
    { method: 'GET' },
    { method: 'POST' },
    { method: 'GET', prompt: 'none' },
    { method: 'POST', prompt: 'none' },
  ] as const)(
    'every connection is asked about, so a program on this computer cannot pass for a connected Claude Code: %o',
    async (request, { db }) => {
      const { auth, cookie } = await signedIn(db);
      await connect(auth, CLAUDE_CODE, { cookie, access: 'read_write' });

      const { page } = await askToConnect(auth, CLAUDE_CODE, {
        cookie,
        ...request,
      });

      expect(page.host).toBe(HOST);
      expect(page.pathname).toBe('/connect');
    },
  );

  test('connecting again can change the access', async ({ db }) => {
    const { auth, cookie } = await signedIn(db);
    await connect(auth, CLAUDE, { cookie, access: 'read_write' });

    const { scope } = await connect(auth, CLAUDE, { cookie, access: 'read' });

    expect(scope).toBe('kotsu:read offline_access');
  });

  test('Claude Code may come back to any port of this computer', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);

    const { page } = await askToConnect(auth, CLAUDE_CODE, {
      cookie,
      redirectUri: 'http://localhost:52011/callback',
    });

    expect(page.pathname).toBe('/connect');
  });
});

describe('the connect page', () => {
  test('shows who asks, where the answer goes and the access they ask for', async ({
    db,
  }) => {
    const { auth, cookie, headers } = await signedIn(db);
    const { query } = await askToConnect(auth, CLAUDE_CODE, { cookie });

    expect(await findConnectRequest({ auth, headers, query })).toEqual({
      clientName: 'Claude Code',
      returnsTo: 'localhost:3118',
      access: 'read_write',
    });
  });

  test('a request without the read scope shows nothing: every access starts with reading', async ({
    db,
  }) => {
    const { auth, cookie, headers } = await signedIn(db);
    const { query } = await askToConnect(auth, CLAUDE, {
      cookie,
      scope: 'kotsu:write offline_access',
    });

    expect(await findConnectRequest({ auth, headers, query })).toBeNull();
    expect(
      await answerConnectRequest({ auth, headers, query, access: 'read' }),
    ).toBeNull();
  });

  test('a link changed on the way shows nothing and cannot be answered', async ({
    db,
  }) => {
    const { auth, cookie, headers } = await signedIn(db);
    const { page } = await askToConnect(auth, CLAUDE, {
      cookie,
      scope: 'kotsu:read',
    });
    page.searchParams.set('scope', ALL_SCOPES);
    const query = page.search.slice(1);

    expect(await findConnectRequest({ auth, headers, query })).toBeNull();
    expect(
      await answerConnectRequest({ auth, headers, query, access: 'read' }),
    ).toBeNull();
  });

  test('Cancel tells the assistant no', async ({ db }) => {
    const { auth, cookie, headers } = await signedIn(db);
    const { query } = await askToConnect(auth, CLAUDE, { cookie });

    const url = await answerConnectRequest({
      auth,
      headers,
      query,
      access: null,
    });

    const answer = new URL(url ?? ISSUER);
    expect(answer.host).toBe('claude.ai');
    expect(Object.fromEntries(answer.searchParams)).toMatchObject({
      error: 'access_denied',
      state: 'state-of-the-assistant',
      iss: ISSUER,
    });
  });

  test('on the production domain the answer names the issuer that the metadata names', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);
    const { query } = await askToConnect(auth, CLAUDE, { cookie });
    const metadata = await auth.handler(
      new Request(
        'https://kotsu.devazx.com/.well-known/oauth-authorization-server/api/auth',
      ),
    );
    const { issuer } = (await metadata.json()) as { issuer: string };

    const url = await answerConnectRequest({
      auth,
      headers: new Headers({
        host: 'kotsu.devazx.com',
        'x-forwarded-host': 'kotsu.devazx.com',
        'x-forwarded-proto': 'https',
        cookie,
      }),
      query,
      access: null,
    });

    expect(issuer).toBe('https://kotsu.devazx.com/api/auth');
    expect(new URL(url ?? ISSUER).searchParams.get('iss')).toBe(issuer);
  });
});

describe('tokens', () => {
  test.for([
    ['Claude', CLAUDE],
    ['Claude Code', CLAUDE_CODE],
    ['ChatGPT, which signs with its key,', CHATGPT],
  ] as const)(
    '%s gets an access and a refresh token',
    async ([, client], { db }) => {
      const { auth, cookie } = await signedIn(db);

      const tokens = await connect(auth, client, {
        cookie,
        access: 'read_write',
      });

      expect(tokens).toMatchObject({
        access_token: expect.stringMatching(/^kotsu_at_/) as string,
        refresh_token: expect.stringMatching(/^kotsu_rt_/) as string,
        scope: ALL_SCOPES,
      });
    },
  );

  test('read only leaves the write scope out, after a refresh too', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);

    const first = await connect(auth, CLAUDE, { cookie, access: 'read' });
    const second = await tokensIn(
      await refresh(auth, CLAUDE, first.refresh_token),
    );

    expect(first.scope).toBe('kotsu:read offline_access');
    expect(second.scope).toBe('kotsu:read offline_access');
    expect(second.access_token).not.toBe(first.access_token);
    expect(second.refresh_token).not.toBe(first.refresh_token);
  });

  test('ChatGPT gets nothing without its signature, and one signature works once', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);
    const { refresh_token } = await connect(auth, CHATGPT, {
      cookie,
      access: 'read',
    });
    const form = { grant_type: 'refresh_token', refresh_token };
    const signed = { ...form, ...signatureOf(CHATGPT) };

    expect((await askForTokens(auth, CHATGPT, form)).ok).toBe(false);
    expect((await askForTokens(auth, CHATGPT, signed)).ok).toBe(true);
    expect((await askForTokens(auth, CHATGPT, signed)).ok).toBe(false);
  });

  test('the database keeps only hashes of them', async ({ db }) => {
    const { auth, cookie } = await signedIn(db);

    const tokens = await connect(auth, CLAUDE, { cookie, access: 'read' });

    const rows = JSON.stringify([
      await db.select().from(oauthAccessToken),
      await db.select().from(oauthRefreshToken),
    ]);
    expect(rows).not.toContain(tokens.access_token.slice('kotsu_at_'.length));
    expect(rows).not.toContain(tokens.refresh_token.slice('kotsu_rt_'.length));
  });

  test('an old refresh token used again after the retry window ends the connection', async ({
    db,
  }) => {
    const { auth, cookie } = await signedIn(db);
    const first = await connect(auth, CLAUDE, { cookie, access: 'read' });
    const second = await tokensIn(
      await refresh(auth, CLAUDE, first.refresh_token),
    );
    await db
      .update(oauthRefreshToken)
      .set({ rotationReplayExpiresAt: new Date(Date.now() - 1000) });

    const replay = await refresh(auth, CLAUDE, first.refresh_token);
    const next = await refresh(auth, CLAUDE, second.refresh_token);

    expect(await replay.json()).toMatchObject({ error: 'invalid_grant' });
    expect(await next.json()).toMatchObject({ error: 'invalid_grant' });
  });
});

describe('expired OAuth rows', () => {
  test('a sign-in deletes them and keeps the live ones', async ({ db }) => {
    const { auth, sentCodes, cookie } = await signedIn(db);
    const yesterday = new Date(Date.now() - DAY_MS);
    await connect(auth, CLAUDE, { cookie, access: 'read' });
    await db.update(oauthAccessToken).set({ expiresAt: yesterday });
    await db.update(oauthRefreshToken).set({ expiresAt: yesterday });
    await db
      .insert(oauthClientAssertion)
      .values({ id: 'used-long-ago', expiresAt: yesterday });
    await connect(auth, CLAUDE_CODE, { cookie, access: 'read' });

    await signIn(auth, sentCodes);

    const live = [{ clientId: CLAUDE_CODE.id }];
    expect(
      await db
        .select({ clientId: oauthAccessToken.clientId })
        .from(oauthAccessToken),
    ).toEqual(live);
    expect(
      await db
        .select({ clientId: oauthRefreshToken.clientId })
        .from(oauthRefreshToken),
    ).toEqual(live);
    expect(await db.$count(oauthClientAssertion)).toBe(0);
  });
});
