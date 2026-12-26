import 'server-only';

import { MCP_SCOPES } from '@/lib/oauth-scopes';

const METADATA_PATH = '/.well-known/oauth-protected-resource';
const AUTHORIZATION_SERVER_PATH = '/api/auth';

export function protectedResourceMetadata(mcpUrl: string) {
  return {
    resource: mcpUrl,
    resource_name: 'Kotsu',
    authorization_servers: [new URL(AUTHORIZATION_SERVER_PATH, mcpUrl).href],
    scopes_supported: MCP_SCOPES,
    bearer_methods_supported: ['header'],
  };
}

export function signInChallenge(mcpUrl: string) {
  const { origin, pathname } = new URL(mcpUrl);
  return `Bearer resource_metadata="${origin}${METADATA_PATH}${pathname}", scope="${MCP_SCOPES.join(' ')}"`;
}
