import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  customType,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

import { REVIEW_RESULTS } from '@/lib/review-results';

import { user } from './auth';
import { card } from './cards';
import { item, shelf } from './shelves';

export const reviewResult = pgEnum('review_result', REVIEW_RESULTS);

const orderKey = customType<{ data: string }>({
  dataType: () => 'text collate "C"',
});

export const practicePreset = pgTable(
  'practice_preset',
  {
    id: uuid('id')
      .default(sql`uuidv7()`)
      .primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    mix: boolean('mix').notNull().default(true),
    favourWeak: boolean('favour_weak').notNull().default(true),
    position: orderKey('position').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique('practice_preset_id_user_id_unique').on(table.id, table.userId),
    index('practice_preset_user_id_position_idx').on(
      table.userId,
      table.position,
    ),
    check(
      'practice_preset_name_length',
      sql`char_length(${table.name}) between 1 and 60`,
    ),
  ],
);

export const practicePresetSource = pgTable(
  'practice_preset_source',
  {
    presetId: uuid('preset_id').notNull(),
    position: smallint('position').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    itemId: uuid('item_id'),
    shelfId: uuid('shelf_id'),
    count: smallint('count').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.presetId, table.position] }),
    foreignKey({
      name: 'practice_preset_source_preset_id_user_id_fkey',
      columns: [table.presetId, table.userId],
      foreignColumns: [practicePreset.id, practicePreset.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'practice_preset_source_item_id_user_id_fkey',
      columns: [table.itemId, table.userId],
      foreignColumns: [item.id, item.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'practice_preset_source_shelf_id_user_id_fkey',
      columns: [table.shelfId, table.userId],
      foreignColumns: [shelf.id, shelf.userId],
    }).onDelete('cascade'),
    index('practice_preset_source_item_id_idx').on(table.itemId),
    index('practice_preset_source_shelf_id_idx').on(table.shelfId),
    check(
      'practice_preset_source_one_target',
      sql`num_nonnulls(${table.itemId}, ${table.shelfId}) = 1`,
    ),
    check(
      'practice_preset_source_count_range',
      sql`${table.count} between 1 and 200`,
    ),
  ],
);

export const practiceSession = pgTable(
  'practice_session',
  {
    id: uuid('id')
      .default(sql`uuidv7()`)
      .primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    presetId: uuid('preset_id'),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique('practice_session_id_user_id_unique').on(table.id, table.userId),
    foreignKey({
      name: 'practice_session_preset_id_user_id_fkey',
      columns: [table.presetId, table.userId],
      foreignColumns: [practicePreset.id, practicePreset.userId],
    }),
    index('practice_session_user_id_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);

export const practiceSessionCard = pgTable(
  'practice_session_card',
  {
    sessionId: uuid('session_id').notNull(),
    position: smallint('position').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    cardId: uuid('card_id').notNull(),
    result: reviewResult('result'),
    answeredAt: timestamp('answered_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.sessionId, table.position] }),
    unique('practice_session_card_session_id_card_id_unique').on(
      table.sessionId,
      table.cardId,
    ),
    foreignKey({
      name: 'practice_session_card_session_id_user_id_fkey',
      columns: [table.sessionId, table.userId],
      foreignColumns: [practiceSession.id, practiceSession.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'practice_session_card_card_id_user_id_fkey',
      columns: [table.cardId, table.userId],
      foreignColumns: [card.id, card.userId],
    }).onDelete('cascade'),
    index('practice_session_card_card_id_idx').on(table.cardId),
    check(
      'practice_session_card_answered_together',
      sql`(${table.result} is null) = (${table.answeredAt} is null)`,
    ),
  ],
);
