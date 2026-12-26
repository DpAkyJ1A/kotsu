import { describe, expect, test } from 'vitest';

import { isTrustedClient } from './trusted-clients';

describe('isTrustedClient', () => {
  test.for([
    'https://claude.ai/oauth/mcp-oauth-client-metadata',
    'https://claude.ai/oauth/claude-code-client-metadata',
    'https://chatgpt.com/oauth/client.json',
    'https://chatgpt.com/oauth/abc123/client.json',
  ])('lets in %s', (clientId) => {
    expect(isTrustedClient(clientId)).toBe(true);
  });

  test.for([
    'https://evil.example/oauth/client.json',
    'https://claude.ai.evil.example/oauth/client.json',
    'https://claude.ai@evil.example/oauth/client.json',
    'https://claude.ai/public/artifacts/client.json',
    'http://claude.ai/oauth/mcp-oauth-client-metadata',
  ])('keeps out %s', (clientId) => {
    expect(isTrustedClient(clientId)).toBe(false);
  });
});
