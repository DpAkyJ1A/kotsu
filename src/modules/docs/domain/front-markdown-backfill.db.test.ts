import { readFileSync } from 'node:fs';

import type { JSONContent } from '@tiptap/core';
import { sql } from 'drizzle-orm';
import { expect } from 'vitest';

import { dbTest as test } from '@/server/db/testing';

import { inlineToMarkdown } from '../core/markdown/inline-to-markdown';

const MIGRATION = 'drizzle/20261130140338_card_front_markdown/migration.sql';

const FRONTS = [
  'la cocina',
  'a *b* _c_ `d` ~e~ [f] \\ g',
  '<b>tag</b> & &amp; 1 < 2',
  'la cocina\nel horno',
  '# heading',
  '- item',
  '+ plus',
  '> quote',
  '1. first',
  '2) second',
  'C#',
  ' edges ',
];

function questionOf(front: string): JSONContent[] {
  return front
    .split('\n')
    .flatMap((line, index) => [
      ...(index > 0 ? [{ type: 'hardBreak' }] : []),
      ...(line ? [{ type: 'text', text: line }] : []),
    ]);
}

function backfillStatements() {
  return readFileSync(MIGRATION, 'utf8')
    .split('--> statement-breakpoint')
    .map((statement) => statement.trim())
    .filter((statement) => statement.startsWith('UPDATE'));
}

test("the migration's backfill writes an old plain question as the save writes it", async ({
  db,
}) => {
  await db.execute(
    sql`create temp table card (front text, front_markdown text) on commit drop`,
  );
  for (const front of FRONTS) {
    await db.execute(sql`insert into card (front) values (${front})`);
  }
  for (const statement of backfillStatements()) {
    await db.execute(sql.raw(statement));
  }

  const rows = await db.execute<{ front: string; front_markdown: string }>(
    sql`select front, front_markdown from card`,
    'objects',
  );

  expect(rows).toEqual(
    FRONTS.map((front) => ({
      front,
      front_markdown: inlineToMarkdown(questionOf(front)),
    })),
  );
});
