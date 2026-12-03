import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import { user } from '@/server/db/schema/auth';
import { dbTest as test } from '@/server/db/testing';
import { AppError } from '@/server/domain';

import { NOW, signIn } from './testing';
import { createToken, listTokens, revokeToken } from './tokens';
import { verifyToken } from './verify-token';

const LATER = new Date('2026-12-04T18:30:00Z');

describe('verifyToken', () => {
  test("answers with the token's owner and scope", async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, {
      name: 'Claude Code',
      scope: 'read_write',
    });

    expect(await verifyToken({ db, now: NOW }, raw)).toEqual({
      userId: ada.userId,
      scope: 'read_write',
    });
  });

  test('answers with the read scope of a read-only token', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    expect(await verifyToken({ db, now: NOW }, raw)).toMatchObject({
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

    expect(await verifyToken({ db, now: NOW }, adas.raw)).toMatchObject({
      userId: ada.userId,
    });
    expect(await verifyToken({ db, now: NOW }, beas.raw)).toMatchObject({
      userId: bea.userId,
    });
  });

  test('marks when the token was last used', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await verifyToken({ db, now: NOW }, raw);
    await verifyToken({ db, now: LATER }, raw);

    expect(await listTokens(ada)).toMatchObject([{ lastUsedAt: LATER }]);
  });

  test('refuses a revoked token', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token, raw } = await createToken(ada, {
      name: 'Cursor',
      scope: 'read',
    });

    await revokeToken(ada, { id: token.id });

    expect(await verifyToken({ db, now: NOW }, raw)).toBeNull();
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

    expect(await verifyToken({ db, now: NOW }, raw)).toMatchObject({
      userId: ada.userId,
    });
  });

  test('refuses a token that differs in one character', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });
    const last = raw.at(-1) === 'a' ? 'b' : 'a';

    expect(
      await verifyToken({ db, now: NOW }, raw.slice(0, -1) + last),
    ).toBeNull();
    expect(await listTokens(ada)).toMatchObject([{ lastUsedAt: null }]);
  });

  test('refuses the token of a deleted user', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await db.delete(user).where(eq(user.id, ada.userId));

    expect(await verifyToken({ db, now: NOW }, raw)).toBeNull();
  });

  test('refuses what is not a token at all', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    for (const notToken of ['', 'kotsu_', ` ${raw}`, `Bearer ${raw}`]) {
      expect(await verifyToken({ db, now: NOW }, notToken)).toBeNull();
    }
    expect(await listTokens(ada)).toMatchObject([{ lastUsedAt: null }]);
  });
});
