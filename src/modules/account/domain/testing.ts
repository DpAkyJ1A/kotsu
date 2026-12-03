import 'server-only';

import { createUser } from '@/server/auth/testing';
import type { Ctx } from '@/server/ctx/load-ctx';
import { ctxOf } from '@/server/ctx/testing';
import type { Db } from '@/server/db/client';

export const NOW = new Date('2026-12-03T09:00:00Z');

export async function signIn(db: Db, email: string): Promise<Ctx> {
  return ctxOf(db, await createUser(db, email), NOW);
}
