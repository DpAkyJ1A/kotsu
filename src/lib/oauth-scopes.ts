import type { TokenScope } from './token-scopes';

const READ_SCOPE = 'kotsu:read';
const WRITE_SCOPE = 'kotsu:write';

export const MCP_SCOPES = [READ_SCOPE, WRITE_SCOPE];

export function accessOf(scopes: readonly string[]): TokenScope | null {
  if (!scopes.includes(READ_SCOPE)) return null;
  return scopes.includes(WRITE_SCOPE) ? 'read_write' : 'read';
}

export function scopesWithin(access: TokenScope, requested: readonly string[]) {
  return requested.filter(
    (scope) => scope !== WRITE_SCOPE || access === 'read_write',
  );
}
