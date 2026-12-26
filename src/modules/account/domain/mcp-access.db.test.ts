import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { eq } from 'drizzle-orm';
import { describe, expect, vi } from 'vitest';
import { z } from 'zod';

import type { TokenScope } from '@/lib/token-scopes';
import { connect as connectAssistant } from '@/server/auth/oauth-testing';
import { CLAUDE } from '@/server/auth/published-clients-testing';
import {
  createTestAuth,
  EMAIL,
  MCP_URL,
  signIn as signInWithCode,
} from '@/server/auth/testing';
import type { Db } from '@/server/db/client';
import { user } from '@/server/db/schema/auth';
import { dbTest as test } from '@/server/db/testing';
import { AppError } from '@/server/domain';
import { createMcpRoute } from '@/server/mcp/create-mcp-route';
import { defineTool } from '@/server/mcp/define-tool';

import { MCP_REQUESTS_PER_MINUTE } from '../core/mcp-rate-limit';
import { mcpAccess } from './mcp-access';
import { NOW, signIn } from './testing';
import { createToken, revokeToken } from './tokens';

const LATER_THIS_MINUTE = new Date(NOW.getTime() + 42_000);
const NEXT_MINUTE = new Date(NOW.getTime() + 60_000);

const whoAmI = defineTool({
  name: 'who_am_i',
  description: 'Answers with the id of the user the token belongs to.',
  input: z.object({}),
  readOnly: true,
  run: (ctx) => Promise.resolve(ctx.userId),
  format: (userId) => userId,
});

const rename = defineTool({
  name: 'rename',
  description: 'Pretends to write.',
  input: z.object({ name: z.string() }),
  readOnly: false,
  run: (_, { name }) => Promise.resolve(name),
  format: (name) => `renamed to ${name}`,
});

const missing = defineTool({
  name: 'missing',
  description: 'Fails the way a domain call fails.',
  input: z.object({}),
  readOnly: true,
  run: () => Promise.reject(new AppError('NOT_FOUND')),
  format: () => '',
});

const broken = defineTool({
  name: 'broken',
  description: 'Fails the way a bug fails.',
  input: z.object({}),
  readOnly: true,
  run: () => Promise.reject(new Error('connection to the database lost')),
  format: () => '',
});

function routeFor(db: Db, now = NOW) {
  return createMcpRoute({
    mcpUrl: MCP_URL,
    authenticate: (request) =>
      mcpAccess({ db, now, mcpUrl: MCP_URL }, request.headers),
    tools: [whoAmI, rename, missing, broken],
  });
}

async function connect(db: Db, token: string) {
  const route = routeFor(db);
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      fetch: (url, init) => route(new Request(url, init)),
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  return client;
}

const PING = { jsonrpc: '2.0', id: 1, method: 'ping' };

function ping(
  db: Db,
  {
    token,
    now,
    body = PING,
  }: { token?: string; now?: Date; body?: unknown } = {},
) {
  return routeFor(
    db,
    now,
  )(
    new Request(MCP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    }),
  );
}

async function tokenOf(db: Db, email: string, scope: TokenScope = 'read') {
  const ctx = await signIn(db, email);
  const { token, raw } = await createToken(ctx, { name: 'Claude Code', scope });
  return { ctx, token, raw };
}

async function pingTimes(db: Db, token: string, times: number) {
  for (let i = 0; i < times; i += 1) await ping(db, { token });
}

describe('MCP route: who may call', () => {
  test('a client with a token connects and calls a tool as its user', async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    const client = await connect(db, ada.raw);

    expect(
      await client.callTool({ name: 'who_am_i', arguments: {} }),
    ).toMatchObject({ content: [{ type: 'text', text: ada.ctx.userId }] });
  });

  test('an assistant connected through OAuth calls the tools it was given access to, as the user who connected it', async ({
    db,
  }) => {
    const { auth, sentCodes } = createTestAuth(db);
    const cookie = await signInWithCode(auth, sentCodes);
    const { access_token } = await connectAssistant(auth, CLAUDE, {
      cookie,
      access: 'read',
    });

    const [ada] = await db.select().from(user).where(eq(user.email, EMAIL));

    const client = await connect(db, access_token);
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name)).not.toContain('rename');
    expect(
      await client.callTool({ name: 'who_am_i', arguments: {} }),
    ).toMatchObject({ content: [{ type: 'text', text: ada?.id }] });
  });

  test('a request without a token gets 401 that says where to sign in', async ({
    db,
  }) => {
    const response = await ping(db);

    expect(response.status).toBe(401);
    expect(response.headers.get('WWW-Authenticate')).toContain(
      'resource_metadata="http://localhost:5687/.well-known/oauth-protected-resource/api/mcp"',
    );
  });

  test('a request with an unknown or revoked token gets 401', async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    await revokeToken(ada.ctx, { id: ada.token.id });

    expect((await ping(db, { token: ada.raw })).status).toBe(401);
    expect((await ping(db, { token: 'kotsu_nope' })).status).toBe(401);
  });

  test('a GET without a token gets 401 too', async ({ db }) => {
    const response = await routeFor(db)(new Request(MCP_URL));

    expect(response.status).toBe(401);
  });

  test('a client without a token cannot connect', async ({ db }) => {
    await expect(connect(db, '')).rejects.toThrow();
  });
});

describe('MCP route: tools by scope', () => {
  test('a read token sees only the read tools', async ({ db }) => {
    const ada = await tokenOf(db, 'ada@example.com', 'read');
    const client = await connect(db, ada.raw);

    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name)).toEqual([
      'who_am_i',
      'missing',
      'broken',
    ]);
  });

  test('a read and write token sees every tool, the write one marked so', async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com', 'read_write');
    const client = await connect(db, ada.raw);

    const { tools } = await client.listTools();

    expect(tools).toMatchObject([
      { name: 'who_am_i', annotations: { readOnlyHint: true } },
      {
        name: 'rename',
        annotations: { readOnlyHint: false, destructiveHint: false },
      },
      { name: 'missing', annotations: { readOnlyHint: true } },
      { name: 'broken', annotations: { readOnlyHint: true } },
    ]);
  });

  test('a read token cannot call a write tool', async ({ db }) => {
    const ada = await tokenOf(db, 'ada@example.com', 'read');
    const client = await connect(db, ada.raw);

    await expect(
      client.callTool({ name: 'rename', arguments: { name: 'Ada' } }),
    ).rejects.toThrow('Tool rename not found');
  });

  test('a read and write token calls a write tool', async ({ db }) => {
    const ada = await tokenOf(db, 'ada@example.com', 'read_write');
    const client = await connect(db, ada.raw);

    expect(
      await client.callTool({ name: 'rename', arguments: { name: 'Ada' } }),
    ).toMatchObject({ content: [{ type: 'text', text: 'renamed to Ada' }] });
  });
});

describe('MCP route: tool errors', () => {
  test("a domain error comes back as a tool error with the error's code and a hint", async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    const client = await connect(db, ada.raw);

    expect(
      await client.callTool({ name: 'missing', arguments: {} }),
    ).toMatchObject({
      isError: true,
      content: [
        { type: 'text', text: expect.stringMatching(/^NOT_FOUND: /) as string },
      ],
    });
  });

  test('any other failure is logged and comes back as INTERNAL', async ({
    db,
  }) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const ada = await tokenOf(db, 'ada@example.com');
    const client = await connect(db, ada.raw);

    expect(
      await client.callTool({ name: 'broken', arguments: {} }),
    ).toMatchObject({
      isError: true,
      content: [
        { type: 'text', text: expect.stringMatching(/^INTERNAL: /) as string },
      ],
    });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  test('input that breaks the schema is refused before the tool runs', async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com', 'read_write');
    const client = await connect(db, ada.raw);

    expect(
      await client.callTool({ name: 'rename', arguments: { name: 42 } }),
    ).toMatchObject({
      isError: true,
      content: [
        { text: expect.stringContaining('Invalid arguments') as string },
      ],
    });
  });
});

describe('MCP route: 60 requests a minute per user', () => {
  test('the 61st request in a minute gets 429 with the seconds to wait', async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    await pingTimes(db, ada.raw, MCP_REQUESTS_PER_MINUTE);

    const response = await ping(db, {
      token: ada.raw,
      now: LATER_THIS_MINUTE,
    });

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('18');
  });

  test("the 61st request gets 429 from another of the user's tokens too", async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    const cursor = await createToken(ada.ctx, {
      name: 'Cursor',
      scope: 'read',
    });
    await pingTimes(db, ada.raw, MCP_REQUESTS_PER_MINUTE);

    expect((await ping(db, { token: cursor.raw })).status).toBe(429);
  });

  test('the 60th request still passes', async ({ db }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    await pingTimes(db, ada.raw, MCP_REQUESTS_PER_MINUTE - 1);

    expect((await ping(db, { token: ada.raw })).status).toBe(200);
  });

  test("another user's requests don't count", async ({ db }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    const bea = await tokenOf(db, 'bea@example.com');
    await pingTimes(db, ada.raw, MCP_REQUESTS_PER_MINUTE);

    expect((await ping(db, { token: bea.raw })).status).toBe(200);
  });

  test('a batch of messages is refused, so it cannot pass as one request', async ({
    db,
  }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    const call = {
      jsonrpc: '2.0',
      method: 'tools/call',
      params: { name: 'who_am_i', arguments: {} },
    };

    const answer = await ping(db, {
      token: ada.raw,
      body: [
        { ...call, id: 1 },
        { ...call, id: 2 },
      ],
    });

    expect(answer.status).toBe(400);
  });

  test('the next minute lets requests through again', async ({ db }) => {
    const ada = await tokenOf(db, 'ada@example.com');
    await pingTimes(db, ada.raw, MCP_REQUESTS_PER_MINUTE + 1);

    expect((await ping(db, { token: ada.raw, now: NEXT_MINUTE })).status).toBe(
      200,
    );
  });
});
