import { createHash, randomInt } from 'node:crypto';

import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { expect, type Page } from '@playwright/test';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { apiToken } from '@/server/db/schema/api-tokens';

import { signInWithCode, test, userIdOf } from './fixtures';

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const TOKEN_RANDOM_LENGTH = 43;
const TOKEN_PREFIX_LENGTH = 12;
const MIN_GAP_BETWEEN_REFRESHES_MS = 3_000;

test.use({ locale: 'en-US' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

test.skip(
  ({ isMobile }) => isMobile,
  'The sidebar is for wide screens; phones get the Shelves tab',
);

test.beforeEach(async ({ page, visitor }) => {
  await page.clock.install();
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
});

function sidebarShelvesOf(page: Page) {
  return page.getByRole('navigation', { name: /^shelves$/i });
}

async function createWriteToken(db: NodePgDatabase, email: string) {
  const raw = randomRawToken();
  await db.insert(apiToken).values({
    userId: await userIdOf(db, email),
    name: 'Claude Code',
    tokenHash: createHash('sha256').update(raw).digest(),
    prefix: raw.slice(0, TOKEN_PREFIX_LENGTH),
    scope: 'read_write',
  });
  return raw;
}

function randomRawToken() {
  const random = Array.from(
    { length: TOKEN_RANDOM_LENGTH },
    () => BASE62[randomInt(BASE62.length)],
  );
  return `kotsu_${random.join('')}`;
}

async function leaveTheLastRefreshBehind(page: Page) {
  await page.clock.fastForward(MIN_GAP_BETWEEN_REFRESHES_MS);
}

async function createShelfThroughMcp(
  baseURL: string,
  token: string,
  name: string,
) {
  const client = new Client({ name: 'e2e', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL('/api/mcp', baseURL), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  const result = await client.callTool({
    name: 'create_shelf',
    arguments: { name },
  });
  await client.close();
  expect(result.isError ?? false).toBe(false);
}

async function hideAndShow(page: Page) {
  await page.evaluate(() => {
    for (const visibility of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', {
        value: visibility,
        configurable: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }
  });
}

test('a shelf an assistant makes through MCP shows in the sidebar once the tab comes back into view', async ({
  page,
  baseURL,
  db,
  visitor,
}) => {
  const token = await createWriteToken(db, visitor.email);
  const sidebar = sidebarShelvesOf(page);
  await expect(sidebar).toBeVisible();

  await createShelfThroughMcp(baseURL ?? '', token, 'Made by Claude');
  await expect(
    sidebar.getByRole('link', { name: 'Made by Claude' }),
  ).toBeHidden();

  await leaveTheLastRefreshBehind(page);
  await hideAndShow(page);

  await expect(
    sidebar.getByRole('link', { name: 'Made by Claude' }),
  ).toBeVisible();
});

test('a shelf made in another window shows once this window takes the focus back', async ({
  page,
  baseURL,
  db,
  visitor,
}) => {
  const token = await createWriteToken(db, visitor.email);
  const sidebar = sidebarShelvesOf(page);
  await expect(sidebar).toBeVisible();

  await createShelfThroughMcp(baseURL ?? '', token, 'Made beside');
  await leaveTheLastRefreshBehind(page);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));
  });

  await expect(
    sidebar.getByRole('link', { name: 'Made beside' }),
  ).toBeVisible();
});

test('a look back soon after the last refresh still shows what the assistant made meanwhile', async ({
  page,
  baseURL,
  db,
  visitor,
}) => {
  const token = await createWriteToken(db, visitor.email);
  const sidebar = sidebarShelvesOf(page);
  await expect(sidebar).toBeVisible();
  await leaveTheLastRefreshBehind(page);
  await hideAndShow(page);

  await createShelfThroughMcp(baseURL ?? '', token, 'Made while you looked');
  await page.clock.fastForward(1_000);
  await hideAndShow(page);
  await page.clock.fastForward(MIN_GAP_BETWEEN_REFRESHES_MS);

  await expect(
    sidebar.getByRole('link', { name: 'Made while you looked' }),
  ).toBeVisible();
});
