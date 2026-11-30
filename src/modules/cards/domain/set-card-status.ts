import 'server-only';

import { and, eq } from 'drizzle-orm';

import type { CardStatus } from '@/lib/card-statuses';
import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import { AppError } from '@/server/domain';

export async function setCardStatus(
  ctx: Ctx,
  id: string,
  status: CardStatus,
): Promise<void> {
  const [updated] = await ctx.db
    .update(card)
    .set({ status })
    .where(and(eq(card.id, id), eq(card.userId, ctx.userId)))
    .returning({ id: card.id });
  if (!updated) throw new AppError('NOT_FOUND');
}
