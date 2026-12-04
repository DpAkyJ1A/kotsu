import 'server-only';

import { defineTool } from '@/server/mcp/define-tool';

import { LIMITS, SearchInput, type SearchResults } from '../core/search';
import { search } from './queries';

export const searchTool = defineTool({
  name: 'search',
  description: `Searches the user's shelves, docs and cards for the words in q, each matched by its beginning (cas finds casa), a typo in a title forgiven. Answers with up to ${String(LIMITS.shelves)} shelves, ${String(LIMITS.items)} docs or sheets with a snippet of the text around the words, and ${String(LIMITS.cards)} cards with their question and the doc they are in.`,
  input: SearchInput,
  readOnly: true,
  run: search,
  format: (results) => JSON.stringify(withTextSnippets(results)),
});

function withTextSnippets({ items, ...rest }: SearchResults) {
  return {
    ...rest,
    items: items.map(({ snippet, ...found }) => ({
      ...found,
      snippet: snippet?.map(({ text }) => text).join('') ?? null,
    })),
  };
}
