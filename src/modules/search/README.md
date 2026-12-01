# search

⌘K and the Search tab: search across shelves, items and cards.

- **Writes:** nothing; it only reads.
- **Depends on:** `cards` (only live cards are found).

`search(ctx, { q })` answers three groups, each ranked, from three queries run side by side: shelves (at most 5), docs
and sheets (at most 10) and live cards (at most 10).

- **Words.** Postgres splits the query the way it split the text (config `simple`, the same as the stored `search`
  columns), and every word has to match as the beginning of a word: `irreg pas` finds "irregular verbs in the past".
  `simple` knows no word forms, so `карточка` doesn't find `карточки`, while `карт` finds both.
- **Typos.** A shelf name or an item title also matches when it is close enough to the whole query
  (`word_similarity` from `pg_trgm`, at least 0.4): `pracitce` finds "Practice", `испанкий` finds "Испанский".
  Doc text and cards are matched by words only.
- **Order.** Full-text rank first (a title counts more than the text, a card's question more than its answer), then
  how close the title is to the query.
- **Snippet.** An item found by its text carries a short piece of it around the match (`ts_headline`), split into
  parts with the matched words marked (`core/snippet.ts`). An item found by its title alone has no snippet.
