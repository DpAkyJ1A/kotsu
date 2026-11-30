import 'server-only';

import { and, desc, eq, inArray, isNotNull } from 'drizzle-orm';

import type { Ctx } from '@/server/ctx/load-ctx';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';

const RECENT_SESSIONS = 2;

export async function seenRecently(ctx: Ctx): Promise<Set<string>> {
  const latest = ctx.db
    .select({ id: practiceSession.id })
    .from(practiceSession)
    .where(eq(practiceSession.userId, ctx.userId))
    .orderBy(desc(practiceSession.createdAt), desc(practiceSession.id))
    .limit(RECENT_SESSIONS);
  const answered = await ctx.db
    .selectDistinct({ cardId: practiceSessionCard.cardId })
    .from(practiceSessionCard)
    .where(
      and(
        eq(practiceSessionCard.userId, ctx.userId),
        inArray(practiceSessionCard.sessionId, latest),
        isNotNull(practiceSessionCard.result),
      ),
    );
  return new Set(answered.map(({ cardId }) => cardId));
}
