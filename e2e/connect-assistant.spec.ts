import { createHash, randomBytes, randomUUID } from 'node:crypto';

import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { type APIRequestContext, expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { oauthClient, oauthClientResource } from '@/server/db/schema/oauth';

import { signInWithCode, test as base } from './fixtures';

const CALLBACK = 'https://assistant.example/callback';
const MCP_URL = 'http://localhost:5687/api/mcp';

const test = base.extend<{ clientId: string }>({
  clientId: async ({ db, request }, provide) => {
    await request.get('/.well-known/oauth-authorization-server/api/auth');
    const clientId = `e2e-${randomUUID()}`;
    await registerAssistant(db, clientId);
    await provide(clientId);
    await db.delete(oauthClient).where(eq(oauthClient.clientId, clientId));
  },
});

test.use({ locale: 'en-US' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

async function registerAssistant(db: NodePgDatabase, clientId: string) {
  await db.insert(oauthClient).values({
    clientId,
    name: 'Claude',
    redirectUris: [CALLBACK],
    grantTypes: ['authorization_code', 'refresh_token'],
    responseTypes: ['code'],
    tokenEndpointAuthMethod: 'none',
    applicationType: 'web',
  });
  await db
    .insert(oauthClientResource)
    .values({ clientId, resourceId: MCP_URL });
}

function connectLink(clientId: string) {
  const verifier = randomBytes(32).toString('base64url');
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: CALLBACK,
    scope: 'kotsu:read kotsu:write offline_access',
    state: 'e2e',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    resource: MCP_URL,
  });
  return { verifier, link: `/api/auth/oauth2/authorize?${query}` };
}

async function answerForTheAssistant(page: Page) {
  await page.route(`${CALLBACK}?*`, (route) =>
    route.fulfill({ body: 'Back in the assistant' }),
  );
}

async function answerOf(page: Page) {
  await page.waitForURL(`${CALLBACK}?*`);
  return new URL(page.url()).searchParams;
}

async function exchangeCode(
  request: APIRequestContext,
  form: Record<string, string>,
) {
  const response = await request.post('/api/auth/oauth2/token', {
    form: {
      grant_type: 'authorization_code',
      redirect_uri: CALLBACK,
      resource: MCP_URL,
      ...form,
    },
  });
  expect(response.status()).toBe(200);
  return (await response.json()) as { access_token: string };
}

async function connectAsAssistant(
  page: Page,
  request: APIRequestContext,
  clientId: string,
) {
  const { link, verifier } = connectLink(clientId);
  await answerForTheAssistant(page);
  await page.goto(link);
  await page.getByRole('button', { name: 'Allow' }).click();
  const answer = await answerOf(page);
  const { access_token } = await exchangeCode(request, {
    client_id: clientId,
    code: answer.get('code') ?? '',
    code_verifier: verifier,
  });
  return access_token;
}

async function mcpClient(token: string) {
  const client = new Client({ name: 'e2e', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  return client;
}

async function toolNames(token: string) {
  const client = await mcpClient(token);
  const { tools } = await client.listTools();
  await client.close();
  return tools.map(({ name }) => name);
}

async function pickAccess(page: Page, access: string) {
  const saved = page.waitForResponse('/api/connected-apps');
  await page.getByRole('button', { name: 'Access for Claude' }).click();
  await page.getByRole('menuitemradio', { name: access }).click();
  await saved;
  await expect(
    page.getByRole('button', { name: `Access for Claude: ${access}` }),
  ).toBeVisible();
}

test('a visitor signs in, picks read only and the assistant can read but not write', async ({
  page,
  request,
  visitor,
  clientId,
}) => {
  const { link, verifier } = connectLink(clientId);
  await answerForTheAssistant(page);

  await page.goto(link);
  await expect(page).toHaveURL(/\/sign-in\?next=/);
  await page.getByLabel('Email').fill(visitor.email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  await page.getByLabel('Code').fill(await visitor.readCode());

  await expect(
    page.getByRole('heading', { name: 'Connect Claude to Kotsu' }),
  ).toBeVisible();
  await expect(page.getByText(visitor.email)).toBeVisible();
  await expect(page.getByText('assistant.example')).toBeVisible();
  await page.getByRole('button', { name: 'Only let it read' }).click();
  await page.getByRole('button', { name: 'Allow read only' }).click();

  const answer = await answerOf(page);
  const { access_token } = await exchangeCode(request, {
    client_id: clientId,
    code: answer.get('code') ?? '',
    code_verifier: verifier,
  });
  const tools = await toolNames(access_token);
  expect(tools).toContain('read_doc');
  expect(tools).not.toContain('create_doc');
});

test('a connected assistant is listed in Settings and is refused right after Disconnect', async ({
  page,
  request,
  visitor,
  clientId,
}) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
  const token = await connectAsAssistant(page, request, clientId);
  expect(await toolNames(token)).toContain('create_doc');

  await page.goto('/settings/assistants');
  const apps = page.getByRole('region', { name: 'Connected apps' });
  await expect(apps.getByRole('listitem')).toContainText(
    /^Claude.*Last used.*Read & write/,
  );
  await apps.getByRole('button', { name: 'Disconnect Claude' }).click();
  const confirm = page.getByRole('dialog', { name: 'Disconnect Claude?' });
  await confirm.getByRole('button', { name: 'Disconnect' }).click();
  await expect(confirm).toBeHidden();
  await expect(apps).toBeHidden();

  const refusal = await request.post('/api/mcp', {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(refusal.status()).toBe(401);
});

test('an assistant already at work stops writing after Read only in Settings and writes again after Read & write', async ({
  page,
  request,
  visitor,
  clientId,
}) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
  const assistant = await mcpClient(
    await connectAsAssistant(page, request, clientId),
  );
  const createShelf = (name: string) =>
    assistant.callTool({ name: 'create_shelf', arguments: { name } });
  expect((await createShelf('Verbs')).isError).toBeFalsy();

  await page.goto('/settings/assistants');
  const access = page.getByRole('button', { name: 'Access for Claude' });
  await expect(access).toHaveText('Read & write');
  await pickAccess(page, 'Read only');
  await expect(createShelf('Nouns')).rejects.toThrow(/create_shelf/);

  await pickAccess(page, 'Read & write');
  expect((await createShelf('Nouns')).isError).toBeFalsy();
  await assistant.close();
});

test('Cancel goes back to the assistant with nothing given', async ({
  page,
  visitor,
  clientId,
}) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
  await answerForTheAssistant(page);

  await page.goto(connectLink(clientId).link);
  await page.getByRole('button', { name: 'Cancel' }).click();

  const answer = await answerOf(page);
  expect(answer.get('error')).toBe('access_denied');
  expect(answer.has('code')).toBe(false);
});

test('a link changed on the way asks to start again', async ({
  page,
  visitor,
  clientId,
}) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');

  await page.goto(connectLink(clientId).link);
  await expect(page).toHaveURL(/\/connect\?/);
  await page.goto(page.url().replace('kotsu%3Awrite', 'kotsu%3Aread'));

  await expect(
    page.getByRole('heading', { name: "This link doesn't work any more" }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allow' })).toHaveCount(0);
});

test('an assistant finds the way to sign in from the refusal alone', async ({
  request,
}) => {
  const refusal = await request.post('/api/mcp');
  expect(refusal.status()).toBe(401);
  const challenge = refusal.headers()['www-authenticate'] ?? '';
  const metadataUrl = /resource_metadata="([^"]+)"/.exec(challenge)?.[1] ?? '';

  const resource = (await (await request.get(metadataUrl)).json()) as {
    resource: string;
    authorization_servers: string[];
  };
  expect(resource.resource).toBe(MCP_URL);

  const { origin, pathname } = new URL(resource.authorization_servers[0] ?? '');
  const server = await request.get(
    `${origin}/.well-known/oauth-authorization-server${pathname}`,
  );
  expect(await server.json()).toMatchObject({
    issuer: resource.authorization_servers[0],
  });
});
