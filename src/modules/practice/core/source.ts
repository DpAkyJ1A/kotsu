import { z } from 'zod';

import type { CardStatus } from '@/lib/card-statuses';

import type { SetToDraw } from './draw';

export const MAX_CARDS_PER_SET = 200;

export const Source = z.union([
  z.strictObject({ itemId: z.uuid(), count: z.int().min(1) }),
  z.strictObject({ shelfId: z.uuid(), count: z.int().min(1) }),
]);

export type Source = z.output<typeof Source>;

export type SourceCard = {
  id: string;
  status: CardStatus;
  itemId: string;
  shelfId: string;
};

export function setsToDraw(
  sources: readonly Source[],
  cards: readonly SourceCard[],
): SetToDraw[] {
  return sources.map((source) => ({
    count: source.count,
    cards: cards.filter((card) =>
      'itemId' in source
        ? card.itemId === source.itemId
        : card.shelfId === source.shelfId,
    ),
  }));
}
