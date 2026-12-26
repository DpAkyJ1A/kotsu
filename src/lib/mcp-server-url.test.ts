import { describe, expect, test } from 'vitest';

import { mcpServerUrl } from './mcp-server-url';

describe('mcpServerUrl', () => {
  test('puts the MCP route on the origin', () => {
    expect(mcpServerUrl('https://kotsu.example.com')).toBe(
      'https://kotsu.example.com/api/mcp',
    );
  });

  test('keeps the port of a local server', () => {
    expect(mcpServerUrl('http://localhost:5687')).toBe(
      'http://localhost:5687/api/mcp',
    );
  });
});
