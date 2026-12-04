import 'server-only';

import { defineTool } from '@/server/mcp/define-tool';

import { CARDS_PER_PAGE, ListCardsInput } from '../core/card-list';
import { listCards } from './list-cards';

export const listCardsTool = defineTool({
  name: 'list_cards',
  description: `Lists the user's question-and-answer cards in the order they stand in their docs, ${String(CARDS_PER_PAGE)} at a time. Each card has its question (front, plain text), its answer (back, Markdown), its status (new: not learned yet, review: still being learned, got_it: learned) and lastSeen, the ISO time it was last answered in practice (null if never). Narrow the list with shelfId, itemId (a doc) or status, all optional. The answer has total; when nextOffset is not null, call again with it as offset for the next page.`,
  input: ListCardsInput,
  readOnly: true,
  run: listCards,
  format: (list) => JSON.stringify(list),
});
