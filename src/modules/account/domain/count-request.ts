import 'server-only';

import { sql, type WithSubquery } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

import type { Ctx } from '@/server/ctx/load-ctx';
import { mcpRateLimit } from '@/server/db/schema/mcp-rate-limit';

import { rateWindowStart } from '../core/mcp-rate-limit';

type Owner = WithSubquery & { userId: PgColumn };

export function countRequest(
  { db, now }: Pick<Ctx, 'db' | 'now'>,
  owner: Owner,
) {
  const windowStart = rateWindowStart(now);
  return db.$with('counter').as(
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
}
