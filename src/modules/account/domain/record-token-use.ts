import 'server-only';

import { eq, sql } from 'drizzle-orm';

import type { Ctx } from '@/server/ctx/load-ctx';
import { apiToken } from '@/server/db/schema/api-tokens';
import { mcpRateLimit } from '@/server/db/schema/mcp-rate-limit';

import { looksLikeToken } from '../core/api-token';
import { rateWindowStart } from '../core/mcp-rate-limit';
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
  const windowStart = rateWindowStart(now);
  const counter = db.$with('counter').as(
    db
      .insert(mcpRateLimit)
      .select((qb) =>
        qb
          .select({
            userId: owner.userId,
            windowStart: sql`${windowStart}`.as('window_start'),
            count: sql`1`.as('count'),
          })
          .from(owner),
      )
      .onConflictDoUpdate({
        target: mcpRateLimit.userId,
        set: {
          count: sql`case when excluded.window_start > ${mcpRateLimit.windowStart} then 1 else ${mcpRateLimit.count} + 1 end`,
          windowStart: sql`greatest(excluded.window_start, ${mcpRateLimit.windowStart})`,
        },
      })
      .returning({ userId: mcpRateLimit.userId, count: mcpRateLimit.count }),
  );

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
