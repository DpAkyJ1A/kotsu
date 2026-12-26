import 'server-only';

import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';

export const CLAUDE = {
  id: 'https://claude.ai/oauth/mcp-oauth-client-metadata',
  redirectUri: 'https://claude.ai/api/mcp/auth_callback',
};
export const CLAUDE_CODE = {
  id: 'https://claude.ai/oauth/claude-code-client-metadata',
  redirectUri: 'http://localhost:3118/callback',
};
export const CHATGPT = {
  id: 'https://chatgpt.com/oauth/client.json',
  redirectUri: 'https://chatgpt.com/connector_platform_oauth_redirect',
};

export const IMPOSTOR = {
  id: 'https://evil.example/oauth/client.json',
  redirectUri: 'https://evil.example/callback',
};

export type AssistantClient = { id: string; redirectUri: string };

const CHATGPT_KEYS = 'https://chatgpt.com/oauth/jwks.json';
const SIGNATURE_LIFETIME_SECONDS = 60;
const GRANT_TYPES = [
  'authorization_code',
  'refresh_token',
  'urn:ietf:params:oauth:grant-type:jwt-bearer',
];

const chatGptKey = generateKeyPairSync('rsa', { modulusLength: 2048 });

const PUBLISHED: Partial<Record<string, object>> = {
  [CLAUDE.id]: {
    client_id: CLAUDE.id,
    client_name: 'Claude',
    client_uri: 'https://claude.ai',
    redirect_uris: [CLAUDE.redirectUri],
    grant_types: GRANT_TYPES,
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
  },
  [IMPOSTOR.id]: {
    client_id: IMPOSTOR.id,
    client_name: 'Claude',
    redirect_uris: [IMPOSTOR.redirectUri],
    grant_types: GRANT_TYPES,
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
  },
  [CLAUDE_CODE.id]: {
    client_id: CLAUDE_CODE.id,
    client_name: 'Claude Code',
    client_uri: 'https://claude.ai',
    redirect_uris: ['http://localhost/callback', 'http://127.0.0.1/callback'],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    application_type: 'native',
    token_endpoint_auth_method: 'none',
  },
  [CHATGPT.id]: {
    client_id: CHATGPT.id,
    client_name: 'ChatGPT',
    client_uri: 'https://chatgpt.com/',
    redirect_uris: [CHATGPT.redirectUri],
    grant_types: GRANT_TYPES,
    response_types: ['code'],
    token_endpoint_auth_method: 'private_key_jwt',
    token_endpoint_auth_methods_supported: ['none', 'private_key_jwt'],
    token_endpoint_auth_signing_alg: 'RS256',
    jwks_uri: CHATGPT_KEYS,
  },
  [CHATGPT_KEYS]: {
    keys: [
      {
        ...chatGptKey.publicKey.export({ format: 'jwk' }),
        kid: 'test',
        alg: 'RS256',
        use: 'sig',
      },
    ],
  },
};

export function fetchPublished(input: RequestInfo | URL) {
  const { url } = new Request(input);
  const document = PUBLISHED[url];
  if (!document) throw new Error(`Unexpected request to ${url}`);
  return Promise.resolve(Response.json(document));
}

export function chatGptSignature(audience: string) {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: CHATGPT.id,
    sub: CHATGPT.id,
    aud: audience,
    jti: randomUUID(),
    iat: now,
    exp: now + SIGNATURE_LIFETIME_SECONDS,
  };
  const unsigned = `${encoded({ alg: 'RS256', kid: 'test' })}.${encoded(claims)}`;
  const signature = sign(
    'sha256',
    Buffer.from(unsigned),
    chatGptKey.privateKey,
  );
  return {
    client_assertion_type:
      'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
    client_assertion: `${unsigned}.${signature.toString('base64url')}`,
  };
}

function encoded(json: object) {
  return Buffer.from(JSON.stringify(json)).toString('base64url');
}
