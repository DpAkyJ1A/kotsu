import 'server-only';

import { sql } from 'drizzle-orm';

import type { Ctx } from './ctx/load-ctx';

export async function lockUserWrites(ctx: Ctx) {
  await ctx.db.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${ctx.userId}, 0))`,
  );
}
