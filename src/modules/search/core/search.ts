import { z } from 'zod';

import type { ItemKind } from '@/lib/item-kinds';
import type { PaletteColor } from '@/lib/palette-colors';

import type { SnippetPart } from './snippet';

export const SearchInput = z.strictObject({ q: z.string().trim().max(200) });

export const LIMITS = { shelves: 5, items: 10, cards: 10 } as const;

type ShelfHit = { id: string; name: string; color: PaletteColor };

type ItemHit = {
  id: string;
  kind: ItemKind;
  title: string;
  shelfName: string;
  snippet: SnippetPart[] | null;
};

type CardHit = {
  id: string;
  itemId: string;
  blockId: string;
  front: string;
  docTitle: string;
};

export type SearchResults = {
  shelves: ShelfHit[];
  items: ItemHit[];
  cards: CardHit[];
};

export const NO_RESULTS: SearchResults = { shelves: [], items: [], cards: [] };
