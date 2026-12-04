import 'server-only';

import { defineTool } from '@/server/mcp/define-tool';

import { GetDocInput } from '../core/doc';
import { docToMarkdown } from '../core/markdown/doc-to-markdown';
import { getDoc } from './queries';

export const readDocTool = defineTool({
  name: 'read_doc',
  description:
    'Reads one of the user\'s docs as Markdown, by its id from list_shelves or search (list_shelves also has its title). A question-and-answer card is written as <details data-status="…"><summary>question</summary>answer</details>, where the status is new (not learned yet), review (still being learned) or got_it (learned).',
  input: GetDocInput,
  readOnly: true,
  run: getDoc,
  format: ({ content, cardStatuses }) =>
    content ? docToMarkdown(content, cardStatuses) : '',
});
