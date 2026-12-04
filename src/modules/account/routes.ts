import 'server-only';

import { answer } from '@/server/actions';

import { listTokens } from './domain/tokens';

export async function tokensRoute() {
  return Response.json(await answer(listTokens, undefined));
}
