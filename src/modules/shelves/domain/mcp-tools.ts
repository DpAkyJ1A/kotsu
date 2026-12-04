import 'server-only';

import { z } from 'zod';

import { defineTool } from '@/server/mcp/define-tool';

import { shelfTree } from '../core/shelf-tree';
import { getNavigation } from './queries';

export const listShelvesTool = defineTool({
  name: 'list_shelves',
  description:
    "Lists the user's shelves in their order, each with the items on it: docs (text with question-and-answer cards, read with read_doc) and sheets. Ids here are what the other tools take.",
  input: z.strictObject({}),
  readOnly: true,
  run: getNavigation,
  format: (navigation) => JSON.stringify(shelfTree(navigation)),
});
