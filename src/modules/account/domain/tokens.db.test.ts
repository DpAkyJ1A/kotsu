import { createHash } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect } from 'vitest';

import { apiToken } from '@/server/db/schema/api-tokens';
import { dbTest as test } from '@/server/db/testing';
import { AppError } from '@/server/domain';

import { MAX_TOKENS } from '../core/api-token';
import { recordTokenUse } from './record-token-use';
import { NOW, signIn } from './testing';
import {
  createToken,
  listTokens,
  regenerateToken,
  renameToken,
  revokeToken,
} from './tokens';

describe('createToken', () => {
  test('gives the raw token once and lists it by name, prefix and scope', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');

    const { token, raw } = await createToken(ada, {
      name: '  Claude Code · MacBook ',
      scope: 'read_write',
    });

    expect(raw).toMatch(/^kotsu_[0-9A-Za-z]{43}$/);
    expect(token).toMatchObject({
      name: 'Claude Code · MacBook',
      prefix: raw.slice(0, 12),
      scope: 'read_write',
      lastUsedAt: null,
    });
    expect(await listTokens(ada)).toEqual([token]);
  });

  test('keeps only a hash of the raw token in the database', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');

    const { raw } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    const rows = await db
      .select()
      .from(apiToken)
      .where(eq(apiToken.userId, ada.userId));
    expect(rows).toMatchObject([
      {
        tokenHash: createHash('sha256').update(raw).digest(),
        prefix: raw.slice(0, 12),
        name: 'Cursor',
      },
    ]);
  });

  test('never gives the same token twice', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');

    const first = await createToken(ada, { name: 'One', scope: 'read' });
    const second = await createToken(ada, { name: 'One', scope: 'read' });

    expect(second.raw).not.toBe(first.raw);
  });

  test('refuses an empty name, a name over 60 characters and an unknown scope', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');

    for (const input of [
      { name: '   ', scope: 'read' },
      { name: 'a'.repeat(61), scope: 'read' },
      { name: 'Cursor', scope: 'admin' },
    ]) {
      await expect(
        createToken(ada, input as Parameters<typeof createToken>[1]),
      ).rejects.toEqual(new AppError('VALIDATION'));
    }
    expect(await listTokens(ada)).toEqual([]);
  });

  test(`stops at ${String(MAX_TOKENS)} tokens and allows a new one after a revoke`, async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token: first } = await createToken(ada, {
      name: 'First',
      scope: 'read',
    });
    for (let index = 1; index < MAX_TOKENS; index++) {
      await createToken(ada, { name: `Token ${String(index)}`, scope: 'read' });
    }

    await expect(
      createToken(ada, { name: 'One more', scope: 'read' }),
    ).rejects.toEqual(new AppError('LIMIT'));

    await revokeToken(ada, { id: first.id });
    await expect(
      createToken(ada, { name: 'One more', scope: 'read' }),
    ).resolves.toMatchObject({ token: { name: 'One more' } });
  });

  test("doesn't count another user's tokens towards the limit", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    for (let index = 0; index < MAX_TOKENS; index++) {
      await createToken(bea, { name: `Token ${String(index)}`, scope: 'read' });
    }

    await expect(
      createToken(ada, { name: 'Cursor', scope: 'read' }),
    ).resolves.toMatchObject({ token: { name: 'Cursor' } });
  });
});

describe('listTokens', () => {
  test("lists the newest first and never another user's tokens", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    await createToken(ada, { name: 'Older', scope: 'read' });
    await createToken(bea, { name: 'Bea’s', scope: 'read' });
    await createToken(ada, { name: 'Newer', scope: 'read_write' });

    const names = (await listTokens(ada)).map(({ name }) => name);

    expect(names).toEqual(['Newer', 'Older']);
  });
});

describe('renameToken', () => {
  test('gives the token a new name and keeps the rest', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    const renamed = await renameToken(ada, {
      id: token.id,
      name: ' Cursor · iMac ',
    });

    expect(renamed).toEqual({ ...token, name: 'Cursor · iMac' });
    expect(await listTokens(ada)).toEqual([renamed]);
  });

  test.for(['', '   ', 'x'.repeat(61)])(
    'refuses the name %j',
    async (name, { db }) => {
      const ada = await signIn(db, 'ada@example.com');
      const { token } = await createToken(ada, {
        name: 'Cursor',
        scope: 'read',
      });

      await expect(renameToken(ada, { id: token.id, name })).rejects.toEqual(
        new AppError('VALIDATION'),
      );
    },
  );

  test("answers NOT_FOUND for another user's token and leaves it", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const { token } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await expect(
      renameToken(bea, { id: token.id, name: 'Mine now' }),
    ).rejects.toEqual(new AppError('NOT_FOUND'));
    expect(await listTokens(ada)).toEqual([token]);
  });
});

describe('regenerateToken', () => {
  test('gives a new raw token with the same name and access, and the old one stops working', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const old = await createToken(ada, { name: 'Cursor', scope: 'read' });
    await recordTokenUse({ db, now: NOW }, old.raw);

    const { token, raw } = await regenerateToken(ada, { id: old.token.id });

    expect(raw).toMatch(/^kotsu_[0-9A-Za-z]{43}$/);
    expect(raw).not.toBe(old.raw);
    expect(token).toEqual({
      ...old.token,
      prefix: raw.slice(0, 12),
      lastUsedAt: null,
    });
    expect(await recordTokenUse({ db, now: NOW }, old.raw)).toBeNull();
    expect(await recordTokenUse({ db, now: NOW }, raw)).toMatchObject({
      userId: ada.userId,
      scope: 'read',
    });
  });

  test("answers NOT_FOUND for another user's token and leaves it working", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const { token, raw } = await createToken(ada, {
      name: 'Cursor',
      scope: 'read',
    });

    await expect(regenerateToken(bea, { id: token.id })).rejects.toEqual(
      new AppError('NOT_FOUND'),
    );
    expect(await recordTokenUse({ db, now: NOW }, raw)).toMatchObject({
      userId: ada.userId,
    });
  });
});

describe('revokeToken', () => {
  test('removes the token from the list', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await revokeToken(ada, { id: token.id });

    expect(await listTokens(ada)).toEqual([]);
  });

  test("answers NOT_FOUND for another user's token and leaves it", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bea = await signIn(db, 'bea@example.com');
    const { token } = await createToken(ada, { name: 'Cursor', scope: 'read' });

    await expect(revokeToken(bea, { id: token.id })).rejects.toEqual(
      new AppError('NOT_FOUND'),
    );
    expect(await listTokens(ada)).toEqual([token]);
  });

  test('answers NOT_FOUND for a token revoked already', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const { token } = await createToken(ada, { name: 'Cursor', scope: 'read' });
    await revokeToken(ada, { id: token.id });

    await expect(revokeToken(ada, { id: token.id })).rejects.toEqual(
      new AppError('NOT_FOUND'),
    );
  });
});
