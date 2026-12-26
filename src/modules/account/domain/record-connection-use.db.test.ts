import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import type { TokenScope } from '@/lib/token-scopes';
import { connect } from '@/server/auth/oauth-testing';
import { CLAUDE } from '@/server/auth/published-clients-testing';
import {
  createTestAuth,
  EMAIL,
  MCP_URL,
  signIn as signInWithCode,
} from '@/server/auth/testing';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';
import { user } from '@/server/db/schema/auth';
import { oauthAccessToken } from '@/server/db/schema/oauth';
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
  return { userId: ada?.id ?? '', ...tokens };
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

  test('refuses a token without the read scope', async ({ db }) => {
    const claude = await connectClaude(db);
    await db.update(oauthAccessToken).set({ scopes: ['kotsu:write'] });

    expect(await use(db, claude.access_token)).toBeNull();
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
