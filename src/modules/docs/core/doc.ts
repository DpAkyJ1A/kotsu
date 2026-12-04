import type { JSONContent } from '@tiptap/core';
import { z } from 'zod';

import type { CardStatuses } from './card-status';
import { DocBody } from './doc-body';
import { hasOpenCard } from './markdown/cards-in-markdown';

export type Doc = {
  id: string;
  content: JSONContent | null;
  version: number;
  sizeBytes: number;
  cardStatuses: CardStatuses;
};

export type SavedDoc = { version: number };

export const GetDocInput = z.strictObject({ id: z.uuid() });

export const GetDocAnchorInput = z.strictObject({
  id: z.uuid(),
  blockId: z.uuid(),
});

export const SaveDocInput = z.strictObject({
  id: z.uuid(),
  version: z.int32().positive(),
  content: DocBody,
});

export type DocSave = z.input<typeof SaveDocInput>;

export const LONGEST_MARKDOWN = 50_000;
export const LONGEST_CARD_FRONT = 500;
export const LONGEST_CARD_BACK = 5_000;
export const MOST_CARDS_AT_ONCE = 200;

const Markdown = z.string().max(LONGEST_MARKDOWN, { abort: true });

function withClosedCards(markdown: z.ZodString) {
  return markdown.refine((value) => !hasOpenCard(value), {
    error: 'A card is left open: close every <details> with </details>.',
  });
}

export const CreateDocFromMarkdownInput = z.strictObject({
  shelfId: z.uuid(),
  title: z.string(),
  markdown: withClosedCards(Markdown),
});

export const AppendMarkdownInput = z.strictObject({
  id: z.uuid(),
  markdown: withClosedCards(Markdown.min(1)),
});

export const CardMarkdown = z.strictObject({
  front: z.string().trim().min(1).max(LONGEST_CARD_FRONT),
  back: z.string().max(LONGEST_CARD_BACK),
});

export type CardMarkdown = z.output<typeof CardMarkdown>;

export const CreateCardsInput = z.strictObject({
  itemId: z.uuid(),
  cards: z.array(CardMarkdown).min(1).max(MOST_CARDS_AT_ONCE),
});

export type Appended = { cards: number };
