import 'server-only';

import { type AnyColumn, type SQL, sql } from 'drizzle-orm';

import { HIT_END, HIT_START } from '../core/snippet';

const NEAR_TITLE = 0.4;

const HEADLINE_OPTIONS = `MaxFragments=1, MaxWords=16, MinWords=8, StartSel=${HIT_START}, StopSel=${HIT_END}`;

export function wordPrefixes(q: string) {
  return sql`(select string_agg(quote_literal(lexeme) || ':*', ' & ')::tsquery from unnest(to_tsvector('simple', ${q})))`;
}

export function titleNear(q: string, title: AnyColumn) {
  return sql`word_similarity(${q}, ${title}) >= ${NEAR_TITLE}`;
}

export function byRelevance(
  words: SQL,
  vector: AnyColumn | SQL,
  q: string,
  title: AnyColumn,
) {
  return [
    sql`ts_rank(${vector}, ${words}) desc nulls last`,
    sql`word_similarity(${q}, ${title}) desc`,
  ];
}

export function textHeadline(words: SQL, vector: AnyColumn, text: AnyColumn) {
  return sql<
    string | null
  >`case when ts_filter(${vector}, '{b}') @@ ${words} then ts_headline('simple', ${text}, ${words}, ${HEADLINE_OPTIONS}) end`;
}
