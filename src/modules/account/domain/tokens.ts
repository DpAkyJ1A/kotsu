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
  RevokeTokenInput,
  TOKEN_PREFIX_LENGTH,
  TOKEN_RANDOM_LENGTH,
  TOKEN_START,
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
      .values({
        userId: ctx.userId,
        name,
        scope,
        tokenHash: hashToken(raw),
        prefix: raw.slice(0, TOKEN_PREFIX_LENGTH),
      })
      .returning(TOKEN_COLUMNS);
    if (!token) throw new Error('The insert returned no token');
    return { token, raw };
  },
);

export const revokeToken = command(RevokeTokenInput, async (ctx, { id }) => {
  const revoked = await ctx.db
    .delete(apiToken)
    .where(and(eq(apiToken.id, id), eq(apiToken.userId, ctx.userId)))
    .returning({ id: apiToken.id });
  if (revoked.length === 0) throw new AppError('NOT_FOUND');
});

function newRawToken() {
  return (
    TOKEN_START + generateRandomString(TOKEN_RANDOM_LENGTH, 'a-z', 'A-Z', '0-9')
  );
}
