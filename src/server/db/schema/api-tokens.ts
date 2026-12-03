import { sql } from 'drizzle-orm';
import {
  bytea,
  check,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { TOKEN_SCOPES } from '@/lib/token-scopes';

import { user } from './auth';

export const tokenScope = pgEnum('token_scope', TOKEN_SCOPES);

export const apiToken = pgTable(
  'api_token',
  {
    id: uuid('id')
      .default(sql`uuidv7()`)
      .primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    tokenHash: bytea('token_hash').notNull().unique(),
    prefix: text('prefix').notNull(),
    scope: tokenScope('scope').notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('api_token_user_id_idx').on(table.userId),
    check(
      'api_token_name_length',
      sql`char_length(${table.name}) between 1 and 60`,
    ),
    check('api_token_prefix_length', sql`char_length(${table.prefix}) = 12`),
    check(
      'api_token_token_hash_length',
      sql`octet_length(${table.tokenHash}) = 32`,
    ),
  ],
);
