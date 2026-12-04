import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import type { Db } from '@/server/db/client';
import { user } from '@/server/db/schema/auth';
import { dbTest as test } from '@/server/db/testing';
import { AppError } from '@/server/domain';

import { recordTokenUse } from './record-token-use';
import { NOW, signIn } from './testing';
import { createToken, listTokens, revokeToken } from './tokens';

const LATER = new Date('2026-12-04T18:30:00Z');

describe('recordTokenUse: the token', () => {
  test("answers with the token's owner and scope", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, {
      name: 'Claude Code',
      scope: 'read_write',
    });

    expect(await recordTokenUse({ db, now: NOW }, raw)).toEqual({
      userId: ada.userId,
      scope: 'read_write',
      requestsThisMinute: 1,
    });
  });

  test('answers with the read scope of a read-only token', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    expect(await recordTokenUse({ db, now: NOW }, raw)).toMatchObject({
      scope: 'read',
    });
  });

  test("answers with the owner of each token, never another user's", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const adas = await createToken(ada, { name: 'Cursor', scope: 'read' });
    const beas = await createToken(bea, { name: 'Cursor', scope: 'read' });

    expect(await recordTokenUse({ db, now: NOW }, adas.raw)).toMatchObject({
      userId: ada.userId,
    });
    expect(await recordTokenUse({ db, now: NOW }, beas.raw)).toMatchObject({
      userId: bea.userId,
    });
  });

  test('marks when the token was last used', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await recordTokenUse({ db, now: NOW }, raw);
    await recordTokenUse({ db, now: LATER }, raw);

    expect(await listTokens(ada)).toMatchObject([{ lastUsedAt: LATER }]);
  });

  test('refuses a revoked token', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token, raw } = await createToken(ada, {
      name: 'Cursor',
      scope: 'read',
    });

    await revokeToken(ada, { id: token.id });

    expect(await recordTokenUse({ db, now: NOW }, raw)).toBeNull();
  });

  test('keeps working when another user tries to revoke it', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const { token, raw } = await createToken(ada, {
      name: 'Cursor',
      scope: 'read',
    });

    await expect(revokeToken(bea, { id: token.id })).rejects.toEqual(
      new AppError('NOT_FOUND'),
    );

    expect(await recordTokenUse({ db, now: NOW }, raw)).toMatchObject({
      userId: ada.userId,
    });
  });

  test('refuses a token that differs in one character', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });
    const last = raw.at(-1) === 'a' ? 'b' : 'a';

    expect(
      await recordTokenUse({ db, now: NOW }, raw.slice(0, -1) + last),
    ).toBeNull();
    expect(await listTokens(ada)).toMatchObject([{ lastUsedAt: null }]);
  });

  test('refuses the token of a deleted user', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await db.delete(user).where(eq(user.id, ada.userId));

    expect(await recordTokenUse({ db, now: NOW }, raw)).toBeNull();
  });

  test('refuses what is not a token at all', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    for (const notToken of ['', 'kotsu_', ` ${raw}`, `Bearer ${raw}`]) {
      expect(await recordTokenUse({ db, now: NOW }, notToken)).toBeNull();
    }
    expect(await listTokens(ada)).toMatchObject([{ lastUsedAt: null }]);
  });
});

describe('recordTokenUse: requests this minute', () => {
  const IN_A_SECOND = new Date(NOW.getTime() + 1000);
  const NEXT_MINUTE = new Date(NOW.getTime() + 60_000);

  async function use(db: Db, raw: string, now: Date, times: number) {
    for (let i = 0; i < times; i += 1) {
      await recordTokenUse({ db, now }, raw);
    }
  }

  test('counts every use within the minute', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await use(db, raw, NOW, 2);

    expect(await recordTokenUse({ db, now: IN_A_SECOND }, raw)).toMatchObject({
      requestsThisMinute: 3,
    });
  });

  test("counts the user's tokens together", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const cursor = await createToken(ada, { name: 'Cursor', scope: 'read' });
    const claude = await createToken(ada, {
      name: 'Claude Code',
      scope: 'read_write',
    });

    await use(db, cursor.raw, NOW, 2);

    expect(await recordTokenUse({ db, now: NOW }, claude.raw)).toMatchObject({
      requestsThisMinute: 3,
    });
  });

  test("keeps each user's count apart", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const adas = await createToken(ada, { name: 'Cursor', scope: 'read' });
    const beas = await createToken(bea, { name: 'Cursor', scope: 'read' });

    await use(db, adas.raw, NOW, 5);

    expect(await recordTokenUse({ db, now: NOW }, beas.raw)).toMatchObject({
      requestsThisMinute: 1,
    });
  });

  test('starts again in the next minute', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await use(db, raw, NOW, 5);

    expect(await recordTokenUse({ db, now: NEXT_MINUTE }, raw)).toMatchObject({
      requestsThisMinute: 1,
    });
  });

  test('never moves the minute back for a late clock', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await use(db, raw, NEXT_MINUTE, 2);

    expect(await recordTokenUse({ db, now: NOW }, raw)).toMatchObject({
      requestsThisMinute: 3,
    });
    expect(await recordTokenUse({ db, now: NEXT_MINUTE }, raw)).toMatchObject({
      requestsThisMinute: 4,
    });
  });

  test('counts nothing for a token that does not exist', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token, raw } = await createToken(ada, {
      name: 'Cursor',
      scope: 'read',
    });
    await revokeToken(ada, { id: token.id });
    const fresh = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await use(db, raw, NOW, 3);

    expect(await recordTokenUse({ db, now: NOW }, fresh.raw)).toMatchObject({
      requestsThisMinute: 1,
    });
  });
});
