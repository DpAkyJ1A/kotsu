import 'server-only';

import { and, eq } from 'drizzle-orm';

import { liveCards } from '@/modules/cards/api';
import type { Ctx } from '@/server/ctx/load-ctx';
import { card } from '@/server/db/schema/cards';
import { practiceSessionCard } from '@/server/db/schema/practice';
import { AppError, command } from '@/server/domain';

import { shuffle } from '../core/draw';
import { RepeatSessionInput } from '../core/session';
import { finishSession } from './commands';
import { insertSession } from './insert-session';
import { ownDeck } from './own';

export const repeatSession = command.tx(
  RepeatSessionInput,
  async (ctx, { sessionId, id }) => {
    const { presetId } = await finishSession(ctx, { id: sessionId });
    const toReview = await cardsToReview(ctx, sessionId);
    if (toReview.length === 0) throw new AppError('NOT_FOUND');
    return insertSession(ctx, {
      id,
      presetId,
      deck: shuffle(toReview, Math.random),
    });
  },
);

async function cardsToReview(ctx: Ctx, sessionId: string) {
  const cards = await ctx.db
    .select({ id: card.id })
    .from(practiceSessionCard)
    .innerJoin(card, eq(card.id, practiceSessionCard.cardId))
    .where(
      and(
        ownDeck(ctx, sessionId),
        eq(practiceSessionCard.result, 'review'),
        liveCards(ctx),
      ),
    );
  return cards.map(({ id }) => id);
}
