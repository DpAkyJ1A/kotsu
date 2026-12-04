const MCP_SERVER_NAME = 'kotsu';

export const TOKEN_PLACEHOLDER = '<your-token>';

export function mcpServerUrl(origin: string) {
  return new URL('/api/mcp', origin).href;
}

export function claudeCodeCommand(serverUrl: string, token: string) {
  return `claude mcp add --transport http ${MCP_SERVER_NAME} ${serverUrl} --header "Authorization: Bearer ${token}"`;
}

export function cursorConfig(serverUrl: string, token: string) {
  const config = {
    mcpServers: {
      [MCP_SERVER_NAME]: {
        url: serverUrl,
        headers: { Authorization: `Bearer ${token}` },
      },
    },
  };
  return JSON.stringify(config, null, 2);
}
