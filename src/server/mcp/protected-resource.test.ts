import { describe, expect, test } from 'vitest';

import {
  protectedResourceMetadata,
  signInChallenge,
} from './protected-resource';

const MCP_URL = 'https://kotsu.example.com/api/mcp';

describe('protectedResourceMetadata', () => {
  test('names the MCP address exactly as people paste it, and who gives out its tokens', () => {
    expect(protectedResourceMetadata(MCP_URL)).toMatchObject({
      resource: MCP_URL,
      authorization_servers: ['https://kotsu.example.com/api/auth'],
      scopes_supported: ['kotsu:read', 'kotsu:write'],
    });
  });
});

describe('signInChallenge', () => {
  test('points an assistant to the metadata and the scopes to ask for', () => {
    expect(signInChallenge(MCP_URL)).toBe(
      'Bearer resource_metadata="https://kotsu.example.com/.well-known/oauth-protected-resource/api/mcp", scope="kotsu:read kotsu:write"',
    );
  });
});
