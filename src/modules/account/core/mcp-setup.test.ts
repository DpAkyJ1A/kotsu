import { describe, expect, test } from 'vitest';

import {
  ASSISTANT_SETUPS,
  type AssistantId,
  assistantIdOf,
  mcpServerUrl,
} from './mcp-setup';

const SERVER_URL = 'https://kotsu.example.com/api/mcp';

function setupText(id: AssistantId) {
  return ASSISTANT_SETUPS[id].text({
    serverUrl: SERVER_URL,
    token: 'kotsu_abc',
  });
}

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

describe('assistant setups', () => {
  test('the placeholder token stays inside the quotes of a command', () => {
    expect(
      ASSISTANT_SETUPS['gemini-cli'].text({
        serverUrl: SERVER_URL,
        token: '<your-token>',
      }),
    ).toContain('"Authorization: Bearer <your-token>"');
  });

  test('Claude Code adds the server over HTTP with the token as a bearer header', () => {
    expect(setupText('claude-code')).toBe(
      'claude mcp add --transport http kotsu https://kotsu.example.com/api/mcp --header "Authorization: Bearer kotsu_abc"',
    );
  });

  test('Codex gets a config.toml table with the URL and the bearer header', () => {
    expect(setupText('codex')).toBe(
      [
        '[mcp_servers.kotsu]',
        'url = "https://kotsu.example.com/api/mcp"',
        'http_headers = { Authorization = "Bearer kotsu_abc" }',
      ].join('\n'),
    );
  });

  test('Cursor gets the mcp.json entry with the URL and the bearer header', () => {
    expect(JSON.parse(setupText('cursor'))).toEqual({
      mcpServers: {
        kotsu: {
          url: SERVER_URL,
          headers: { Authorization: 'Bearer kotsu_abc' },
        },
      },
    });
  });

  test('VS Code adds the server with one command that carries it as JSON', () => {
    const command = setupText('vscode');
    const quoted = /^code --add-mcp '(.+)'$/.exec(command)?.[1] ?? '';
    expect(JSON.parse(quoted)).toEqual({
      name: 'kotsu',
      type: 'http',
      url: SERVER_URL,
      headers: { Authorization: 'Bearer kotsu_abc' },
    });
  });

  test('Gemini CLI adds the server for the user over HTTP with the bearer header', () => {
    expect(setupText('gemini-cli')).toBe(
      'gemini mcp add --scope user --transport http --header "Authorization: Bearer kotsu_abc" kotsu https://kotsu.example.com/api/mcp',
    );
  });

  test('Devin gets the mcp_config.json entry over HTTP with the bearer header', () => {
    expect(JSON.parse(setupText('devin'))).toEqual({
      mcpServers: {
        kotsu: {
          url: SERVER_URL,
          transport: 'http',
          headers: { Authorization: 'Bearer kotsu_abc' },
        },
      },
    });
  });
});

describe('assistantIdOf', () => {
  test('keeps a known assistant and falls back to Claude Code for anything else', () => {
    expect(assistantIdOf('codex')).toBe('codex');
    expect(assistantIdOf('windsurf')).toBe('claude-code');
    expect(assistantIdOf(null)).toBe('claude-code');
  });
});
