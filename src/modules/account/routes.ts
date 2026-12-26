import 'server-only';

import { answer } from '@/server/actions';

import { listConnectedApps } from './domain/connected-apps';
import { listTokens } from './domain/tokens';

export async function connectedAppsRoute() {
  return Response.json(await answer(listConnectedApps, undefined));
}

export async function tokensRoute() {
  return Response.json(await answer(listTokens, undefined));
}
