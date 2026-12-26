import 'server-only';

const TRUSTED_CLIENT_IDS = [
  'https://claude.ai/oauth/',
  'https://chatgpt.com/oauth/',
];

export function isTrustedClient(clientId: string) {
  return TRUSTED_CLIENT_IDS.some((start) => clientId.startsWith(start));
}
