import 'server-only';

import { and, eq, inArray, isNull } from 'drizzle-orm';

import type { Ctx } from '@/server/ctx/load-ctx';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';

export function ownSession(ctx: Ctx, id: string) {
  return and(
    eq(practiceSession.id, id),
    eq(practiceSession.userId, ctx.userId),
  );
}

export function ownDeck(ctx: Ctx, sessionId: string) {
  return and(
    eq(practiceSessionCard.sessionId, sessionId),
    eq(practiceSessionCard.userId, ctx.userId),
  );
}

export function cardInOpenSession(
  ctx: Ctx,
  sessionId: string,
  position: number,
) {
  const openSession = ctx.db
    .select({ id: practiceSession.id })
    .from(practiceSession)
    .where(and(ownSession(ctx, sessionId), isNull(practiceSession.finishedAt)));
  return and(
    inArray(practiceSessionCard.sessionId, openSession),
    eq(practiceSessionCard.userId, ctx.userId),
    eq(practiceSessionCard.position, position),
  );
}
