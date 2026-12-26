export function mcpServerUrl(origin: string) {
  return new URL('/api/mcp', origin).href;
}
