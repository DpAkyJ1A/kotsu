const MCP_SERVER_NAME = 'kotsu';

export const TOKEN_PLACEHOLDER = '<your-token>';

export function mcpServerUrl(origin: string) {
  return new URL('/api/mcp', origin).href;
}

export const ASSISTANT_IDS = [
  'claude-code',
  'codex',
  'cursor',
  'vscode',
  'gemini-cli',
  'devin',
] as const;

export type AssistantId = (typeof ASSISTANT_IDS)[number];

type Connection = { serverUrl: string; token: string };

type AssistantSetup = {
  name: string;
  file: string | null;
  text: (connection: Connection) => string;
};

export const ASSISTANT_SETUPS: Record<AssistantId, AssistantSetup> = {
  'claude-code': {
    name: 'Claude Code',
    file: null,
    text: ({ serverUrl, token }) =>
      `claude mcp add --transport http ${MCP_SERVER_NAME} ${serverUrl} --header "${bearerHeader(token)}"`,
  },
  codex: {
    name: 'Codex',
    file: '~/.codex/config.toml',
    text: ({ serverUrl, token }) =>
      [
        `[mcp_servers.${MCP_SERVER_NAME}]`,
        `url = ${JSON.stringify(serverUrl)}`,
        `http_headers = { Authorization = ${JSON.stringify(`Bearer ${token}`)} }`,
      ].join('\n'),
  },
  cursor: {
    name: 'Cursor',
    file: '~/.cursor/mcp.json',
    text: ({ serverUrl, token }) =>
      json({
        mcpServers: {
          [MCP_SERVER_NAME]: { url: serverUrl, headers: authorization(token) },
        },
      }),
  },
  vscode: {
    name: 'VS Code',
    file: null,
    text: ({ serverUrl, token }) =>
      `code --add-mcp '${JSON.stringify({
        name: MCP_SERVER_NAME,
        type: 'http',
        url: serverUrl,
        headers: authorization(token),
      })}'`,
  },
  'gemini-cli': {
    name: 'Gemini CLI',
    file: null,
    text: ({ serverUrl, token }) =>
      `gemini mcp add --scope user --transport http --header "${bearerHeader(token)}" ${MCP_SERVER_NAME} ${serverUrl}`,
  },
  devin: {
    name: 'Devin',
    file: '~/.config/devin/mcp_config.json',
    text: ({ serverUrl, token }) =>
      json({
        mcpServers: {
          [MCP_SERVER_NAME]: {
            url: serverUrl,
            transport: 'http',
            headers: authorization(token),
          },
        },
      }),
  },
};

function bearerHeader(token: string) {
  return `Authorization: ${authorization(token).Authorization}`;
}

function authorization(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function json(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export function assistantIdOf(stored: string | null): AssistantId {
  return ASSISTANT_IDS.find((id) => id === stored) ?? 'claude-code';
}
