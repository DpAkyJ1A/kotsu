import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import {
  allow,
  connect,
  exchangeCode,
  refresh,
  tokensIn,
} from '@/server/auth/oauth-testing';
import { ACCESS_TOKEN_START, hashOAuthToken } from '@/server/auth/oauth-token';
import {
  CHATGPT,
  CLAUDE,
  CLAUDE_CODE,
} from '@/server/auth/published-clients-testing';
import {
  createTestAuth,
  createUser,
  EMAIL,
  MCP_URL,
  post,
  signIn as signInWithCode,
} from '@/server/auth/testing';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { user } from '@/server/db/schema/auth';
import {
  oauthAccessToken,
  oauthConsent,
  oauthRefreshToken,
} from '@/server/db/schema/oauth';
import { dbTest as test } from '@/server/db/testing';

import {
  changeAppAccess,
  disconnectApp,
  listConnectedApps,
} from './connected-apps';
import { recordConnectionUse } from './record-connection-use';
import { NOW } from './testing';

async function signedIn(db: Db) {
  const { auth, sentCodes } = createTestAuth(db);
  const cookie = await signInWithCode(auth, sentCodes);
  const [ada] = await db.select().from(user).where(eq(user.email, EMAIL));
  const ctx = await ctxOf(db, ada?.id ?? '', NOW);
  return { auth, cookie, ctx };
}

function use(db: Db, raw: string) {
  return recordConnectionUse({ db, now: NOW, mcpUrl: MCP_URL }, raw);
}

async function connectGraceToClaude(db: Db) {
  const userId = await createUser(db, 'grace@example.com');
  const scopes = ['kotsu:read'];
  const connection = { clientId: CLAUDE.id, userId, scopes };
  const expiresAt = new Date(NOW.getTime() + 60_000);
  await db.insert(oauthConsent).values(connection);
  await db.insert(oauthAccessToken).values({
    ...connection,
    token: hashOAuthToken('grace'),
    resources: [MCP_URL],
    expiresAt,
  });
  await db
    .insert(oauthRefreshToken)
    .values({ ...connection, token: 'refresh-of-grace', expiresAt });
  return {
    ctx: await ctxOf(db, userId, NOW),
    accessToken: `${ACCESS_TOKEN_START}grace`,
  };
}

function rowsOf(db: Db, clientId: string) {
  return Promise.all(
    [oauthConsent, oauthAccessToken, oauthRefreshToken].map((table) =>
      db.$count(table, eq(table.clientId, clientId)),
    ),
  );
}

async function namesOf(ctx: Parameters<typeof listConnectedApps>[0]) {
  const apps = await listConnectedApps(ctx);
  return apps.map(({ name }) => name).toSorted();
}

describe('listConnectedApps', () => {
  test('gives the name, the access, when it was connected and that it was never used', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE, { cookie, access: 'read' });

    expect(await listConnectedApps(ctx)).toEqual([
      {
        id: expect.any(String) as string,
        clientId: CLAUDE.id,
        name: 'Claude',
        scope: 'read',
        connectedAt: expect.any(Date) as Date,
        lastUsedAt: null,
      },
    ]);
  });

  test('an app connected twice is one row with the access picked last', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE_CODE, { cookie, access: 'read_write' });
    await connect(auth, CLAUDE_CODE, { cookie, access: 'read' });

    expect(await listConnectedApps(ctx)).toMatchObject([
      { name: 'Claude Code', scope: 'read' },
    ]);
  });

  test('an app stays while either of its tokens lives and leaves with the last one', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE, { cookie, access: 'read' });

    await db.update(oauthAccessToken).set({ expiresAt: ctx.now });
    expect(await namesOf(ctx)).toEqual(['Claude']);

    await db.update(oauthRefreshToken).set({ expiresAt: ctx.now });
    expect(await namesOf(ctx)).toEqual([]);
  });

  test('an app connected again after its tokens ran out starts over: a new date, never used', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE, { cookie, access: 'read' });
    await db.update(oauthAccessToken).set({ expiresAt: ctx.now });
    await db.update(oauthRefreshToken).set({ expiresAt: ctx.now });
    await db
      .update(oauthConsent)
      .set({ createdAt: ctx.now, lastUsedAt: ctx.now });

    await connect(auth, CLAUDE, { cookie, access: 'read' });

    const [app] = await listConnectedApps(ctx);
    expect(app?.connectedAt).not.toEqual(ctx.now);
    expect(app?.lastUsedAt).toBeNull();
  });

  test('an app that was allowed but never came for its tokens is not connected', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await allow(auth, CLAUDE, { cookie, access: 'read' });

    expect(await namesOf(ctx)).toEqual([]);
  });

  test('signing out of Kotsu leaves the app connected: it renews its token', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const claude = await connect(auth, CLAUDE, { cookie, access: 'read' });

    const signOut = await post(auth, { path: '/sign-out', body: {}, cookie });
    const renewed = await tokensIn(
      await refresh(auth, CLAUDE, claude.refresh_token),
    );

    expect(signOut.ok).toBe(true);
    expect(await namesOf(ctx)).toEqual(['Claude']);
    expect(await use(db, renewed.access_token)).not.toBeNull();
  });

  test("shows nothing of another person's apps", async ({ db }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE, { cookie, access: 'read' });
    const grace = await connectGraceToClaude(db);
    await db
      .delete(oauthRefreshToken)
      .where(eq(oauthRefreshToken.userId, ctx.userId));
    await db
      .delete(oauthAccessToken)
      .where(eq(oauthAccessToken.userId, ctx.userId));

    expect(await namesOf(ctx)).toEqual([]);
    expect(await namesOf(grace.ctx)).toEqual(['Claude']);
  });
});

describe('changeAppAccess', () => {
  test('read only counts from the next call, and read and write gives writing back to the same token', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const claude = await connect(auth, CLAUDE, {
      cookie,
      access: 'read_write',
    });
    const [app] = await listConnectedApps(ctx);
    const id = app?.id ?? '';

    await changeAppAccess(ctx, { id, scope: 'read' });
    expect(await use(db, claude.access_token)).toMatchObject({ scope: 'read' });
    expect(await listConnectedApps(ctx)).toEqual([
      { ...app, scope: 'read', lastUsedAt: NOW },
    ]);

    await changeAppAccess(ctx, { id, scope: 'read_write' });
    expect(await use(db, claude.access_token)).toMatchObject({
      scope: 'read_write',
    });
  });

  test('an app connected with read only can write after the change, also once its token is renewed', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const chatGpt = await connect(auth, CHATGPT, { cookie, access: 'read' });
    const [app] = await listConnectedApps(ctx);

    await changeAppAccess(ctx, { id: app?.id ?? '', scope: 'read_write' });
    const renewed = await tokensIn(
      await refresh(auth, CHATGPT, chatGpt.refresh_token),
    );

    for (const token of [chatGpt.access_token, renewed.access_token]) {
      expect(await use(db, token)).toMatchObject({ scope: 'read_write' });
    }
  });

  test("leaves the person's other apps and another person's same app as they were", async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE_CODE, { cookie, access: 'read' });
    await connect(auth, CLAUDE, { cookie, access: 'read' });
    const grace = await connectGraceToClaude(db);
    const claude = (await listConnectedApps(ctx)).find(
      ({ name }) => name === 'Claude',
    );

    await changeAppAccess(ctx, { id: claude?.id ?? '', scope: 'read_write' });

    const scopes = (await listConnectedApps(ctx)).map(({ name, scope }) => [
      name,
      scope,
    ]);
    expect(Object.fromEntries(scopes)).toEqual({
      Claude: 'read_write',
      'Claude Code': 'read',
    });
    expect(await use(db, grace.accessToken)).toMatchObject({ scope: 'read' });
  });

  test('a disconnected app is not brought back', async ({ db }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const claude = await connect(auth, CLAUDE, { cookie, access: 'read' });
    const [app] = await listConnectedApps(ctx);
    const id = app?.id ?? '';
    await disconnectApp(ctx, { id });

    await expect(
      changeAppAccess(ctx, { id, scope: 'read_write' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });

    expect(await use(db, claude.access_token)).toBeNull();
    expect(await db.$count(oauthConsent)).toBe(0);
  });

  test("refuses another person's app and leaves its access alone", async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const claude = await connect(auth, CLAUDE, { cookie, access: 'read' });
    const [app] = await listConnectedApps(ctx);
    const grace = await createUser(db, 'grace@example.com');

    await expect(
      changeAppAccess(await ctxOf(db, grace, ctx.now), {
        id: app?.id ?? '',
        scope: 'read_write',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });

    expect(await use(db, claude.access_token)).toMatchObject({ scope: 'read' });
  });
});

describe('disconnectApp', () => {
  test.for([
    ['Claude', CLAUDE],
    ['ChatGPT', CHATGPT],
  ] as const)(
    '%s loses both tokens at once and the other app keeps working',
    async ([name, client], { db }) => {
      const { auth, cookie, ctx } = await signedIn(db);
      const other = await connect(auth, CLAUDE_CODE, {
        cookie,
        access: 'read',
      });
      const tokens = await connect(auth, client, { cookie, access: 'read' });
      const app = (await listConnectedApps(ctx)).find(
        (listed) => listed.name === name,
      );

      await disconnectApp(ctx, { id: app?.id ?? '' });

      expect(await use(db, tokens.access_token)).toBeNull();
      expect(await rowsOf(db, client.id)).toEqual([0, 0, 0]);
      const renewed = await refresh(auth, client, tokens.refresh_token);
      expect(await renewed.json()).toMatchObject({ error: 'invalid_grant' });
      expect(await use(db, other.access_token)).not.toBeNull();
      expect(await namesOf(ctx)).toEqual(['Claude Code']);
    },
  );

  test('a code given out just before gets a token that opens nothing, also when another person has the same app connected', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE, { cookie, access: 'read' });
    const code = await allow(auth, CLAUDE, { cookie, access: 'read' });
    const [app] = await listConnectedApps(ctx);

    await connectGraceToClaude(db);
    await disconnectApp(ctx, { id: app?.id ?? '' });
    const { access_token } = await exchangeCode(auth, CLAUDE, code);

    expect(await use(db, access_token)).toBeNull();
    expect(await namesOf(ctx)).toEqual([]);
  });

  test('that late token stays dead when the app is connected again', async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    await connect(auth, CLAUDE_CODE, { cookie, access: 'read' });
    const code = await allow(auth, CLAUDE_CODE, { cookie, access: 'read' });
    const [app] = await listConnectedApps(ctx);
    await disconnectApp(ctx, { id: app?.id ?? '' });
    const late = await exchangeCode(auth, CLAUDE_CODE, code);

    const again = await connect(auth, CLAUDE_CODE, { cookie, access: 'read' });

    expect(await use(db, late.access_token)).toBeNull();
    const renewed = await refresh(auth, CLAUDE_CODE, late.refresh_token);
    expect(await renewed.json()).toMatchObject({ error: 'invalid_grant' });
    expect(await use(db, again.access_token)).not.toBeNull();
  });

  test("leaves another person's connection to the same app alone", async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const claude = await connect(auth, CLAUDE, { cookie, access: 'read' });
    const grace = await connectGraceToClaude(db);
    const [app] = await listConnectedApps(ctx);

    await disconnectApp(ctx, { id: app?.id ?? '' });

    expect(await use(db, claude.access_token)).toBeNull();
    expect(await use(db, grace.accessToken)).toMatchObject({
      userId: grace.ctx.userId,
    });
    expect(await namesOf(grace.ctx)).toEqual(['Claude']);
  });

  test("refuses another person's app and leaves it connected", async ({
    db,
  }) => {
    const { auth, cookie, ctx } = await signedIn(db);
    const claude = await connect(auth, CLAUDE, { cookie, access: 'read' });
    const [app] = await listConnectedApps(ctx);
    const grace = await createUser(db, 'grace@example.com');

    await expect(
      disconnectApp(await ctxOf(db, grace, ctx.now), { id: app?.id ?? '' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });

    expect(await use(db, claude.access_token)).not.toBeNull();
    expect(await db.$count(oauthConsent)).toBe(1);
  });
});
