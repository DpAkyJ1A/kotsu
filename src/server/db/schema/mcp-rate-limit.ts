import { sql } from 'drizzle-orm';
import { check, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { user } from './auth';

export const mcpRateLimit = pgTable(
  'mcp_rate_limit',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
    count: integer('count').notNull(),
  },
  (table) => [check('mcp_rate_limit_count_positive', sql`${table.count} > 0`)],
);
