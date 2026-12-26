import { expect, test } from 'vitest';

import { assistantOfClient } from './connected-app';

test.for([
  ['https://claude.ai/oauth/mcp-oauth-client-metadata', 'claude'],
  ['https://claude.ai/oauth/claude-code-client-metadata', 'claude-code'],
  ['https://chatgpt.com/oauth/client.json', 'chatgpt'],
  ['https://claude.ai.evil.example/oauth/client.json', null],
] as const)('%s has the logo of %s', ([clientId, assistant]) => {
  expect(assistantOfClient(clientId)).toBe(assistant);
});
