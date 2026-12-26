import 'server-only';

import { eq } from 'drizzle-orm';

import type { Ctx } from '@/server/ctx/load-ctx';
import { apiToken } from '@/server/db/schema/api-tokens';

import { looksLikeToken } from '../core/api-token';
import { countRequest } from './count-request';
import { hashToken } from './token-hash';

export async function recordTokenUse(
  { db, now }: Pick<Ctx, 'db' | 'now'>,
  raw: string,
) {
  if (!looksLikeToken(raw)) return null;

  const owner = db.$with('owner').as(
    db
      .update(apiToken)
      .set({ lastUsedAt: now })
      .where(eq(apiToken.tokenHash, hashToken(raw)))
      .returning({ userId: apiToken.userId, scope: apiToken.scope }),
  );
  const counter = countRequest({ db, now }, owner);

  const [use] = await db
    .with(owner, counter)
    .select({
      userId: owner.userId,
      scope: owner.scope,
      requestsThisMinute: counter.count,
    })
    .from(owner)
    .innerJoin(counter, eq(counter.userId, owner.userId));
  return use ?? null;
}
