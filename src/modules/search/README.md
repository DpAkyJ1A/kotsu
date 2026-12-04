# search

⌘K and the Search tab: search across shelves, items and cards.

- **Writes:** nothing; it only reads.
- **Depends on:** `cards` (only live cards are found), `shelves` (a shelf's dot and address in the results).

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
  parts with the matched words marked (`core/snippet.ts`). The text before the first match keeps only its last
  `MAX_LEAD` characters, from a word start, after a "…": `ts_headline` counts a long link as one word, and a few of
  them would push the match out of the two lines the results show. An item found by its title alone has no snippet.

## Over MCP

The `mcp.ts` door gives `/api/mcp` the `search` tool (task 2.4, `domain/mcp-tools.ts`): the same `search({ q })`, answered as
JSON, a snippet joined into one line of text without its marks.

## In the app

- **`GET /api/search?q=`** (`routes.ts`) answers `search` for the signed-in person.
- **`useSearch(query)`** asks it once the typing pauses for 150 ms and cancels the request for an older query. Until the
  new answer comes it keeps the last results on screen (`searching`), then `ready` or `failed`; an empty query is
  `idle` and asks nothing.
- **`FoundResults`** shows the three groups as cmdk options, the snippet with its matched words in `<mark>`, and while
  nothing is shown a line saying it is searching, found nothing or failed. A shelf opens its page, a doc the doc, a card
  the doc at the card. A doc found by its text (it has a snippet) opens with `?q=<query>`, which opens the doc's find
  panel at the first match (`docs`); found by its title alone, it opens plainly.
- **`SearchCommands`** puts them in the ⌘K palette under the sections and actions, reading the query from the palette's
  field. The palette filters its own commands by their text, and leaves the found results as they came.
- **`SearchScreen`** is the Search tab: the same results under a field of its own, the query kept in the address
  (`/search?q=`, replaced as you type), so Back from a doc brings the same search.
