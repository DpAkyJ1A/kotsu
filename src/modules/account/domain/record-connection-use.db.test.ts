import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import type { TokenScope } from '@/lib/token-scopes';
import { connect } from '@/server/auth/oauth-testing';
import { CLAUDE, CLAUDE_CODE } from '@/server/auth/published-clients-testing';
import {
  createTestAuth,
  EMAIL,
  MCP_URL,
  signIn as signInWithCode,
} from '@/server/auth/testing';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { user } from '@/server/db/schema/auth';
import { oauthAccessToken, oauthConsent } from '@/server/db/schema/oauth';
import { dbTest as test } from '@/server/db/testing';

import { recordConnectionUse } from './record-connection-use';
import { recordTokenUse } from './record-token-use';
import { NOW } from './testing';
import { createToken } from './tokens';

async function connectClaude(db: Db, access: TokenScope = 'read') {
  const { auth, sentCodes } = createTestAuth(db);
  const cookie = await signInWithCode(auth, sentCodes);
  const tokens = await connect(auth, CLAUDE, { cookie, access });
  const [ada] = await db.select().from(user).where(eq(user.email, EMAIL));
  return { auth, cookie, userId: ada?.id ?? '', ...tokens };
}

function use(db: Db, raw: string) {
  return recordConnectionUse({ db, now: NOW, mcpUrl: MCP_URL }, raw);
}

describe('recordConnectionUse', () => {
  test.for(['read', 'read_write'] as const)(
    'answers with the user who connected and the %s access they picked',
    async (access, { db }) => {
      const claude = await connectClaude(db, access);

      expect(await use(db, claude.access_token)).toEqual({
        userId: claude.userId,
        scope: access,
        requestsThisMinute: 1,
      });
    },
  );

  test('refuses an expired token', async ({ db }) => {
    const claude = await connectClaude(db);
    await db.update(oauthAccessToken).set({ expiresAt: NOW });

    expect(await use(db, claude.access_token)).toBeNull();
  });

  test('refuses a revoked token', async ({ db }) => {
    const claude = await connectClaude(db);
    await db.update(oauthAccessToken).set({ revoked: NOW });

    expect(await use(db, claude.access_token)).toBeNull();
  });

  test('refuses a token given out for another address', async ({ db }) => {
    const claude = await connectClaude(db);
    await db
      .update(oauthAccessToken)
      .set({ resources: ['https://another.example/api/mcp'] });

    expect(await use(db, claude.access_token)).toBeNull();
  });

  test('refuses an app that was not allowed to read', async ({ db }) => {
    const claude = await connectClaude(db);
    await db.update(oauthConsent).set({ scopes: ['kotsu:write'] });

    expect(await use(db, claude.access_token)).toBeNull();
  });

  test('connecting again with read only takes writing from the tokens given out before and leaves them reading', async ({
    db,
  }) => {
    const before = await connectClaude(db, 'read_write');

    const after = await connect(before.auth, CLAUDE, {
      cookie: before.cookie,
      access: 'read',
    });

    expect(await use(db, before.access_token)).toMatchObject({ scope: 'read' });
    expect(await use(db, after.access_token)).toMatchObject({ scope: 'read' });
  });

  test('connecting again with read and write lets the tokens given out before write too', async ({
    db,
  }) => {
    const before = await connectClaude(db, 'read');

    await connect(before.auth, CLAUDE, {
      cookie: before.cookie,
      access: 'read_write',
    });

    expect(await use(db, before.access_token)).toMatchObject({
      scope: 'read_write',
    });
  });

  test('refuses a token whose connection is gone', async ({ db }) => {
    const claude = await connectClaude(db);
    await db.delete(oauthConsent);

    expect(await use(db, claude.access_token)).toBeNull();
  });

  test('marks only the app that called as used now', async ({ db }) => {
    const { auth, cookie, access_token } = await connectClaude(db);
    await connect(auth, CLAUDE_CODE, { cookie, access: 'read' });

    await use(db, access_token);

    expect(
      await db
        .select({
          clientId: oauthConsent.clientId,
          lastUsedAt: oauthConsent.lastUsedAt,
        })
        .from(oauthConsent)
        .orderBy(oauthConsent.clientId),
    ).toEqual([
      { clientId: CLAUDE_CODE.id, lastUsedAt: null },
      { clientId: CLAUDE.id, lastUsedAt: NOW },
    ]);
  });

  test('refuses the token of a deleted user', async ({ db }) => {
    const claude = await connectClaude(db);
    await db.delete(user).where(eq(user.id, claude.userId));

    expect(await use(db, claude.access_token)).toBeNull();
  });

  test('refuses a refresh token and what is not a token at all', async ({
    db,
  }) => {
    const claude = await connectClaude(db);

    for (const notToken of [claude.refresh_token, 'kotsu_at_', 'kotsu_', '']) {
      expect(await use(db, notToken)).toBeNull();
    }
  });

  test("shares the user's minute with their personal tokens", async ({
    db,
  }) => {
    const claude = await connectClaude(db);
    const ada = await ctxOf(db, claude.userId, NOW);
    const cursor = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await recordTokenUse({ db, now: NOW }, cursor.raw);

    expect(await use(db, claude.access_token)).toMatchObject({
      requestsThisMinute: 2,
    });
  });
});
