import { z } from 'zod';

import { ITEM_KINDS } from '@/lib/item-kinds';
import { PALETTE_COLORS } from '@/lib/palette-colors';

export const SearchInput = z.strictObject({ q: z.string().trim().max(200) });

export const LIMITS = { shelves: 5, items: 10, cards: 10 } as const;

const SnippetPart = z.object({ text: z.string(), hit: z.boolean() });

export const SearchResults = z.object({
  shelves: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      color: z.enum(PALETTE_COLORS),
    }),
  ),
  items: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(ITEM_KINDS),
      title: z.string(),
      shelfName: z.string(),
      snippet: z.array(SnippetPart).nullable(),
    }),
  ),
  cards: z.array(
    z.object({
      id: z.string(),
      itemId: z.string(),
      blockId: z.string(),
      front: z.string(),
      docTitle: z.string(),
    }),
  ),
});

export type SearchResults = z.infer<typeof SearchResults>;

export type SnippetPart = z.infer<typeof SnippetPart>;

export const NO_RESULTS: SearchResults = { shelves: [], items: [], cards: [] };
