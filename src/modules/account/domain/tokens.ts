import 'server-only';

import { generateRandomString } from 'better-auth/crypto';
import { and, desc, eq } from 'drizzle-orm';

import type { Ctx } from '@/server/ctx/load-ctx';
import { apiToken } from '@/server/db/schema/api-tokens';
import { AppError, command } from '@/server/domain';

import {
  type ApiToken,
  CreateTokenInput,
  MAX_TOKENS,
  RenameTokenInput,
  TOKEN_PREFIX_LENGTH,
  TOKEN_RANDOM_LENGTH,
  TOKEN_START,
  TokenIdInput,
} from '../core/api-token';
import { hashToken } from './token-hash';

const TOKEN_COLUMNS = {
  id: apiToken.id,
  name: apiToken.name,
  prefix: apiToken.prefix,
  scope: apiToken.scope,
  createdAt: apiToken.createdAt,
  lastUsedAt: apiToken.lastUsedAt,
};

export async function listTokens(ctx: Ctx): Promise<ApiToken[]> {
  return ctx.db
    .select(TOKEN_COLUMNS)
    .from(apiToken)
    .where(eq(apiToken.userId, ctx.userId))
    .orderBy(desc(apiToken.id));
}

export const createToken = command(
  CreateTokenInput,
  async (ctx, { name, scope }) => {
    const owned = await ctx.db.$count(
      apiToken,
      eq(apiToken.userId, ctx.userId),
    );
    if (owned >= MAX_TOKENS) throw new AppError('LIMIT');

    const raw = newRawToken();
    const [token] = await ctx.db
      .insert(apiToken)
      .values({ userId: ctx.userId, name, scope, ...secretOf(raw) })
      .returning(TOKEN_COLUMNS);
    if (!token) throw new Error('The insert returned no token');
    return { token, raw };
  },
);

export const renameToken = command(
  RenameTokenInput,
  async (ctx, { id, name }) => {
    const [token] = await ctx.db
      .update(apiToken)
      .set({ name })
      .where(ownToken(ctx, id))
      .returning(TOKEN_COLUMNS);
    if (!token) throw new AppError('NOT_FOUND');
    return token;
  },
);

export const regenerateToken = command(TokenIdInput, async (ctx, { id }) => {
  const raw = newRawToken();
  const [token] = await ctx.db
    .update(apiToken)
    .set({ ...secretOf(raw), lastUsedAt: null })
    .where(ownToken(ctx, id))
    .returning(TOKEN_COLUMNS);
  if (!token) throw new AppError('NOT_FOUND');
  return { token, raw };
});

export const revokeToken = command(TokenIdInput, async (ctx, { id }) => {
  const revoked = await ctx.db
    .delete(apiToken)
    .where(ownToken(ctx, id))
    .returning({ id: apiToken.id });
  if (revoked.length === 0) throw new AppError('NOT_FOUND');
});

function ownToken(ctx: Ctx, id: string) {
  return and(eq(apiToken.id, id), eq(apiToken.userId, ctx.userId));
}

function secretOf(raw: string) {
  return {
    tokenHash: hashToken(raw),
    prefix: raw.slice(0, TOKEN_PREFIX_LENGTH),
  };
}

function newRawToken() {
  return (
    TOKEN_START + generateRandomString(TOKEN_RANDOM_LENGTH, 'a-z', 'A-Z', '0-9')
  );
}
