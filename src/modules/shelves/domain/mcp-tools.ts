import 'server-only';

import { z } from 'zod';

import { defineTool } from '@/server/mcp/define-tool';

import { CreateShelfInput } from '../core/shelf';
import { shelfTree } from '../core/shelf-tree';
import { createShelf } from './commands';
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

export const createShelfTool = defineTool({
  name: 'create_shelf',
  description:
    "Creates a shelf at the end of the user's shelves and answers it as JSON with its id, which create_doc takes. Without a color it gets the one the user's shelves use least.",
  input: CreateShelfInput.omit({ id: true }),
  readOnly: false,
  run: createShelf,
  format: (shelf) => JSON.stringify(shelf),
});
