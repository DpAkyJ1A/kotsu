import { useSyncExternalStore } from 'react';

import { mcpServerUrl } from '../core/mcp-setup';

export function useMcpServerUrl() {
  return useSyncExternalStore(neverChanges, readServerUrl, unknownOnServer);
}

function neverChanges() {
  return () => undefined;
}

function readServerUrl() {
  return mcpServerUrl(window.location.origin);
}

function unknownOnServer() {
  return null;
}
