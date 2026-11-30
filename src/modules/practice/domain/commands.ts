import 'server-only';

import { and, isNotNull, isNull, sql } from 'drizzle-orm';

import { setCardStatus } from '@/modules/cards/api';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { AppError, command } from '@/server/domain';

import {
  AnswerCardInput,
  FinishSessionInput,
  UndoAnswerInput,
} from '../core/session';
import { cardInOpenSession, ownSession } from './own';

export const answerCard = command.tx(
  AnswerCardInput,
  async (ctx, { sessionId, position, result }) => {
    const [answered] = await ctx.db
      .update(practiceSessionCard)
      .set({ result, answeredAt: ctx.now })
      .where(
        and(
          cardInOpenSession(ctx, sessionId, position),
          isNull(practiceSessionCard.result),
        ),
      )
      .returning({ cardId: practiceSessionCard.cardId });
    if (!answered) throw new AppError('NOT_FOUND');
    if (result !== 'skip') await setCardStatus(ctx, answered.cardId, result);
  },
);

export const undoAnswer = command.tx(
  UndoAnswerInput,
  async (ctx, { sessionId, position, previousStatus }) => {
    const [answered] = await ctx.db
      .select({
        cardId: practiceSessionCard.cardId,
        result: practiceSessionCard.result,
      })
      .from(practiceSessionCard)
      .where(
        and(
          cardInOpenSession(ctx, sessionId, position),
          isNotNull(practiceSessionCard.result),
        ),
      )
      .for('update');
    if (!answered) throw new AppError('NOT_FOUND');
    await ctx.db
      .update(practiceSessionCard)
      .set({ result: null, answeredAt: null })
      .where(cardInOpenSession(ctx, sessionId, position));
    if (answered.result !== 'skip') {
      await setCardStatus(ctx, answered.cardId, previousStatus);
    }
  },
);

export const finishSession = command(
  FinishSessionInput,
  async (ctx, { id }) => {
    const [finished] = await ctx.db
      .update(practiceSession)
      .set({
        finishedAt: sql`coalesce(${practiceSession.finishedAt}, ${ctx.now})`,
      })
      .where(ownSession(ctx, id))
      .returning({ presetId: practiceSession.presetId });
    if (!finished) throw new AppError('NOT_FOUND');
    return finished;
  },
);
