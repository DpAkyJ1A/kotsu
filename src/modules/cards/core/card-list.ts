import { z } from 'zod';

import { CARD_STATUSES, type CardStatus } from '@/lib/card-statuses';

export const CARDS_PER_PAGE = 200;

export const ListCardsInput = z.strictObject({
  shelfId: z.uuid().optional(),
  itemId: z.uuid().optional(),
  status: z.enum(CARD_STATUSES).optional(),
  offset: z.int().nonnegative().default(0),
});

type ListedCard = {
  id: string;
  itemId: string;
  front: string;
  back: string;
  status: CardStatus;
  lastSeen: Date | null;
};

export type CardList = {
  total: number;
  nextOffset: number | null;
  cards: ListedCard[];
};

export function nextOffsetAfter(offset: number, listed: number, total: number) {
  const next = offset + listed;
  return next < total ? next : null;
}
