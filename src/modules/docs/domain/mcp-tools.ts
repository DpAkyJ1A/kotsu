import 'server-only';

import { ItemTitle } from '@/modules/shelves/api';
import { defineTool } from '@/server/mcp/define-tool';

import {
  AppendMarkdownInput,
  CreateCardsInput,
  CreateDocFromMarkdownInput,
  GetDocInput,
  LONGEST_CARD_BACK,
  LONGEST_CARD_FRONT,
  LONGEST_MARKDOWN,
  MOST_CARDS_AT_ONCE,
} from '../core/doc';
import { docToMarkdown } from '../core/markdown/doc-to-markdown';
import { appendMarkdown, createCards, createDocFromMarkdown } from './commands';
import { getDoc } from './queries';

const CARD_IN_MARKDOWN =
  'A question-and-answer card is written as read_doc writes it, without the status: <details><summary>question</summary>answer</details>, the answer in Markdown (paragraphs and lists). The closing </details> ends the last line of the answer or stands on a line of its own; a card left open is refused. Cards do not nest: a card inside an answer becomes two plain lines of it, its question and its answer';

const TABLE_IN_MARKDOWN =
  'A table is a Markdown pipe table with a header row, not an HTML table, which stays text. Every row has as many cells as the header: cells past it are dropped, missing ones left empty. A cell holds one line: <br> breaks it, and a pipe in it, inside backticks too, is written \\|. Leave a blank line after the table, or the next line becomes a row, and send a table in one call. A table stands on its own in the doc: inside a quote, a list or an answer its rows become plain lines';

export const readDocTool = defineTool({
  name: 'read_doc',
  description:
    'Reads one of the user\'s docs as Markdown, by its id from list_shelves or search (list_shelves also has its title). A question-and-answer card is written as <details data-status="…"><summary>question</summary>answer</details>, where the status is new (not learned yet), review (still being learned) or got_it (learned). A table is a Markdown pipe table, its first row the header.',
  input: GetDocInput,
  readOnly: true,
  run: getDoc,
  format: ({ content, cardStatuses }) =>
    content ? docToMarkdown(content, cardStatuses) : '',
});

export const createDocTool = defineTool({
  name: 'create_doc',
  description: `Creates a doc at the end of a shelf (shelfId from list_shelves or create_shelf) with a body written in Markdown, up to ${String(LONGEST_MARKDOWN)} characters (add more with append_to_doc). ${CARD_IN_MARKDOWN}; each one becomes a new card the user can practise. ${TABLE_IN_MARKDOWN}. Answers JSON with the doc's id and how many cards were made.`,
  input: CreateDocFromMarkdownInput.extend({ title: ItemTitle }),
  readOnly: false,
  run: createDocFromMarkdown,
  format: ({ id, shelfId, title, cards }) =>
    JSON.stringify({ id, shelfId, title, cards }),
});

export const appendToDocTool = defineTool({
  name: 'append_to_doc',
  description: `Adds Markdown at the end of one of the user's docs (id from list_shelves, search or create_doc), after what is there; the text already in the doc stays as it is. Up to ${String(LONGEST_MARKDOWN)} characters a call: add a long text in parts. ${CARD_IN_MARKDOWN}; each one becomes a new card, new even when it repeats a card the doc has. ${TABLE_IN_MARKDOWN}. Answers JSON with how many cards were added.`,
  input: AppendMarkdownInput,
  readOnly: false,
  run: appendMarkdown,
  format: (appended) => JSON.stringify(appended),
});

export const createCardsTool = defineTool({
  name: 'create_cards',
  description: `Adds up to ${String(MOST_CARDS_AT_ONCE)} question-and-answer cards at the end of one of the user's docs (itemId from list_shelves, search or create_doc). Each card has a front, the question (one line of Markdown up to ${String(LONGEST_CARD_FRONT)} characters; a line break becomes a space), and a back, the answer (Markdown up to ${String(LONGEST_CARD_BACK)} characters: paragraphs and lists). New cards start as new. Answers JSON with how many cards were added.`,
  input: CreateCardsInput,
  readOnly: false,
  run: createCards,
  format: (appended) => JSON.stringify(appended),
});
