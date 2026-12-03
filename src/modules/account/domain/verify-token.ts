import 'server-only';

import { eq } from 'drizzle-orm';

import type { Ctx } from '@/server/ctx/load-ctx';
import { apiToken } from '@/server/db/schema/api-tokens';

import { looksLikeToken } from '../core/api-token';
import { hashToken } from './token-hash';

export async function verifyToken(
  { db, now }: Pick<Ctx, 'db' | 'now'>,
  raw: string,
) {
  if (!looksLikeToken(raw)) return null;

  const [owner] = await db
    .update(apiToken)
    .set({ lastUsedAt: now })
    .where(eq(apiToken.tokenHash, hashToken(raw)))
    .returning({ userId: apiToken.userId, scope: apiToken.scope });
  return owner ?? null;
}
