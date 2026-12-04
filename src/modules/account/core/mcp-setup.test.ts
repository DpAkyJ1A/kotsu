import { describe, expect, test } from 'vitest';

import { claudeCodeCommand, cursorConfig, mcpServerUrl } from './mcp-setup';

const SERVER_URL = 'https://kotsu.example.com/api/mcp';

describe('mcpServerUrl', () => {
  test('puts the MCP route on the origin', () => {
    expect(mcpServerUrl('https://kotsu.example.com')).toBe(SERVER_URL);
  });

  test('keeps the port of a local server', () => {
    expect(mcpServerUrl('http://localhost:5687')).toBe(
      'http://localhost:5687/api/mcp',
    );
  });
});

describe('claudeCodeCommand', () => {
  test('adds the server over HTTP with the token as a bearer header', () => {
    expect(claudeCodeCommand(SERVER_URL, 'kotsu_abc')).toBe(
      'claude mcp add --transport http kotsu https://kotsu.example.com/api/mcp --header "Authorization: Bearer kotsu_abc"',
    );
  });
});

describe('cursorConfig', () => {
  test('is the mcp.json entry with the URL and the bearer header', () => {
    expect(JSON.parse(cursorConfig(SERVER_URL, 'kotsu_abc'))).toEqual({
      mcpServers: {
        kotsu: {
          url: SERVER_URL,
          headers: { Authorization: 'Bearer kotsu_abc' },
        },
      },
    });
  });
});
