import 'server-only';

import type { Ctx } from '@/server/ctx/load-ctx';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';

type NewSession = {
  id: string | undefined;
  presetId: string | null | undefined;
  deck: readonly string[];
};

export async function insertSession(
  ctx: Ctx,
  { id, presetId, deck }: NewSession,
) {
  const [session] = await ctx.db
    .insert(practiceSession)
    .values({ id, userId: ctx.userId, presetId })
    .returning({ id: practiceSession.id });
  if (!session) throw new Error('The insert returned no session');
  await ctx.db.insert(practiceSessionCard).values(
    deck.map((cardId, position) => ({
      sessionId: session.id,
      position,
      userId: ctx.userId,
      cardId,
    })),
  );
  return session;
}
