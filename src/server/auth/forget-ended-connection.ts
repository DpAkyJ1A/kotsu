import 'server-only';

import type { Auth } from './create-auth';

type Connection = { auth: Auth; headers: Headers; clientId: string };

export async function forgetEndedConnection({
  auth,
  headers,
  clientId,
}: Connection) {
  const session = await auth.api.getSession({ headers });
  if (!session) return;

  const { adapter } = await auth.$context;
  const ofThisApp = [
    { field: 'clientId', value: clientId },
    { field: 'userId', value: session.user.id },
  ];
  const alive = [
    ...ofThisApp,
    { field: 'expiresAt', operator: 'gt' as const, value: new Date() },
    { field: 'revoked', value: null },
  ];
  const [consents, accessTokens, refreshTokens] = await Promise.all([
    adapter.count({ model: 'oauthConsent', where: ofThisApp }),
    adapter.count({ model: 'oauthAccessToken', where: alive }),
    adapter.count({ model: 'oauthRefreshToken', where: alive }),
  ]);
  const isConnected = consents > 0 && accessTokens + refreshTokens > 0;
  if (isConnected) return;

  for (const model of [
    'oauthConsent',
    'oauthAccessToken',
    'oauthRefreshToken',
  ]) {
    await adapter.deleteMany({ model, where: ofThisApp });
  }
}
