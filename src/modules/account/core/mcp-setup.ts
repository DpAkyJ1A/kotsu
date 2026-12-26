const MCP_SERVER_NAME = 'kotsu';

export const TOKEN_PLACEHOLDER = '<your-token>';

export const TOKEN_ASSISTANT_IDS = [
  'claude-code',
  'codex',
  'cursor',
  'vscode',
  'gemini-cli',
  'devin',
] as const;

export const ASSISTANT_IDS = [
  'claude',
  'chatgpt',
  ...TOKEN_ASSISTANT_IDS,
] as const;

export type TokenAssistantId = (typeof TOKEN_ASSISTANT_IDS)[number];
export type AssistantId = (typeof ASSISTANT_IDS)[number];

export const ASSISTANT_NAMES: Record<AssistantId, string> = {
  claude: 'Claude',
  chatgpt: 'ChatGPT',
  'claude-code': 'Claude Code',
  codex: 'Codex',
  cursor: 'Cursor',
  vscode: 'VS Code',
  'gemini-cli': 'Gemini CLI',
  devin: 'Devin',
};

type Connection = { serverUrl: string; token: string };

type TokenSetup = {
  file: string | null;
  text: (connection: Connection) => string;
};

export const TOKEN_SETUPS: Record<TokenAssistantId, TokenSetup> = {
  'claude-code': {
    file: null,
    text: ({ serverUrl, token }) =>
      `claude mcp add --transport http ${MCP_SERVER_NAME} ${serverUrl} --header "${bearerHeader(token)}"`,
  },
  codex: {
    file: '~/.codex/config.toml',
    text: ({ serverUrl, token }) =>
      [
        `[mcp_servers.${MCP_SERVER_NAME}]`,
        `url = ${JSON.stringify(serverUrl)}`,
        `http_headers = { Authorization = ${JSON.stringify(`Bearer ${token}`)} }`,
      ].join('\n'),
  },
  cursor: {
    file: '~/.cursor/mcp.json',
    text: ({ serverUrl, token }) =>
      json({
        mcpServers: {
          [MCP_SERVER_NAME]: { url: serverUrl, headers: authorization(token) },
        },
      }),
  },
  vscode: {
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
    file: null,
    text: ({ serverUrl, token }) =>
      `gemini mcp add --scope user --transport http --header "${bearerHeader(token)}" ${MCP_SERVER_NAME} ${serverUrl}`,
  },
  devin: {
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

export function signInCommands(serverUrl: string) {
  return [
    `claude mcp add --transport http ${MCP_SERVER_NAME} ${serverUrl}`,
    `claude mcp login ${MCP_SERVER_NAME}`,
  ].join('\n');
}

export function chosenAmong<Id extends AssistantId>(
  ids: readonly [Id, ...Id[]],
  chosen: string | null,
): Id {
  return ids.find((id) => id === chosen) ?? ids[0];
}
