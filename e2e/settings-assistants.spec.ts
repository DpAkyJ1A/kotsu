import { createHash } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { apiToken } from '@/server/db/schema/api-tokens';
import { user } from '@/server/db/schema/auth';

import { signInWithCode, test } from './fixtures';

const PHONE = { width: 390, height: 844 };
const RAW_TOKEN = /^kotsu_[0-9A-Za-z]{43}$/;

test.use({ locale: 'en-US', colorScheme: 'light' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

test.beforeEach(async ({ page, visitor }) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
});

async function tokensOf(db: NodePgDatabase, email: string) {
  return db
    .select({
      name: apiToken.name,
      scope: apiToken.scope,
      prefix: apiToken.prefix,
      tokenHash: apiToken.tokenHash,
    })
    .from(apiToken)
    .innerJoin(user, eq(user.id, apiToken.userId))
    .where(eq(user.email, email));
}

function sha256(raw: string) {
  return createHash('sha256').update(raw).digest();
}

async function pickAction(page: Page, token: string, action: string) {
  await page
    .getByRole('region', { name: 'Tokens' })
    .getByRole('button', { name: `Actions for ${token}` })
    .click();
  await page.getByRole('menuitem', { name: new RegExp(`^${action}`) }).click();
}

async function createToken(page: Page, name: string, scope?: string) {
  await page.getByRole('button', { name: 'New token' }).click();
  const form = page.getByRole('dialog', { name: 'New token' });
  await form.getByLabel('Name').fill(name);
  if (scope) await form.getByRole('radio', { name: scope }).click();
  await form.getByRole('button', { name: 'Create token' }).click();
  const created = page.getByRole('dialog', { name: 'Token created' });
  const raw = await created
    .getByRole('figure', { name: 'Token' })
    .locator('pre')
    .textContent();
  return { created, raw: raw ?? '' };
}

test.describe('on a wide screen', () => {
  test.skip(
    ({ isMobile }) => isMobile,
    'Phones open the settings as pages, below',
  );

  test('a new token is shown once with its setup, listed by its prefix, and once revoked it is gone', async ({
    page,
    baseURL,
    context,
    visitor,
    db,
  }) => {
    const serverUrl = new URL('/api/mcp', baseURL).href;
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.keyboard.press('ControlOrMeta+Comma');
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await dialog.getByRole('button', { name: 'AI assistants (MCP)' }).click();
    await expect(page).toHaveURL('/calendar?settings=assistants');
    await expect(
      dialog.getByRole('figure', { name: 'Server URL' }),
    ).toContainText(serverUrl);
    const tokens = dialog.getByRole('region', { name: 'Tokens' });
    await expect(tokens.getByText(/^No tokens yet/)).toBeVisible();

    const { created, raw } = await createToken(page, 'Claude Code · MacBook');

    expect(raw).toMatch(RAW_TOKEN);
    await expect(
      created.getByRole('figure', { name: 'Run in a terminal' }),
    ).toContainText(
      `claude mcp add --transport http kotsu ${serverUrl} --header "Authorization: Bearer ${raw}"`,
    );
    await created.getByRole('radio', { name: 'Codex' }).click();
    await expect(
      created.getByRole('figure', {
        name: 'Add to ~/.codex/config.toml',
      }),
    ).toContainText(`http_headers = { Authorization = "Bearer ${raw}" }`);
    await created.getByRole('button', { name: 'Copy Token' }).click();
    await expect(
      created.getByRole('button', { name: 'Copied Token' }),
    ).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(raw);
    await created.getByRole('button', { name: 'Done' }).click();
    await expect(created).toBeHidden();

    await expect(tokens.getByRole('listitem')).toHaveText(
      new RegExp(
        `^Claude Code · MacBook${raw.slice(6, 12)}…Never usedRead & write$`,
      ),
    );
    await expect(dialog.getByText(raw)).toHaveCount(0);
    expect(await tokensOf(db, visitor.email)).toEqual([
      {
        name: 'Claude Code · MacBook',
        scope: 'read_write',
        prefix: raw.slice(0, 12),
        tokenHash: sha256(raw),
      },
    ]);

    await pickAction(page, 'Claude Code · MacBook', 'Revoke');
    await page
      .getByRole('dialog', { name: 'Revoke “Claude Code · MacBook”?' })
      .getByRole('button', { name: 'Revoke' })
      .click();

    await expect(tokens.getByText(/^No tokens yet/)).toBeVisible();
    expect(await tokensOf(db, visitor.email)).toEqual([]);
  });
});

test.describe('a token made earlier', () => {
  test.skip(
    ({ isMobile }) => isMobile,
    'The phone test below covers the menu on a page',
  );

  test('is renamed, and regenerated into a new secret shown once that replaces the old one', async ({
    page,
    visitor,
    db,
  }) => {
    await page.goto('/calendar?settings=assistants');
    const { created, raw: oldRaw } = await createToken(page, 'Cursor');
    await created.getByRole('button', { name: 'Done' }).click();
    const tokens = page.getByRole('region', { name: 'Tokens' });

    await pickAction(page, 'Cursor', 'Rename');
    const rename = page.getByRole('dialog', { name: 'Rename token' });
    await rename.getByLabel('Name').fill('Cursor · iMac');
    await rename.getByRole('button', { name: 'Save' }).click();
    await expect(rename).toBeHidden();
    await expect(tokens.getByRole('listitem')).toContainText('Cursor · iMac');

    await pickAction(page, 'Cursor · iMac', 'Regenerate');
    await page
      .getByRole('dialog', { name: 'Regenerate “Cursor · iMac”?' })
      .getByRole('button', { name: 'Regenerate' })
      .click();
    const regenerated = page.getByRole('dialog', { name: 'Token regenerated' });
    const newRaw =
      (await regenerated
        .getByRole('figure', { name: 'Token' })
        .locator('pre')
        .textContent()) ?? '';

    expect(newRaw).toMatch(RAW_TOKEN);
    expect(newRaw).not.toBe(oldRaw);
    await expect(
      regenerated.getByText("Copy it now. You won't see it again."),
    ).toBeVisible();
    await regenerated.getByRole('button', { name: 'Done' }).click();
    await expect(tokens.getByRole('listitem')).toContainText(
      `${newRaw.slice(6, 12)}…`,
    );
    expect(await tokensOf(db, visitor.email)).toEqual([
      {
        name: 'Cursor · iMac',
        scope: 'read_write',
        prefix: newRaw.slice(0, 12),
        tokenHash: sha256(newRaw),
      },
    ]);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });

  test('the assistants are a settings page of their own, and a read-only token stays read-only', async ({
    page,
    visitor,
    db,
  }) => {
    await page
      .getByRole('main')
      .getByRole('link', { name: 'Settings' })
      .click();
    await page.getByRole('link', { name: 'AI assistants (MCP)' }).click();
    await expect(page).toHaveURL('/settings/assistants');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    const { created } = await createToken(page, 'Cursor', 'Read only');
    await created.getByRole('button', { name: 'Done' }).click();
    const tokens = page.getByRole('region', { name: 'Tokens' });
    await expect(tokens.getByRole('listitem')).toContainText('Read only');
    expect(await tokensOf(db, visitor.email)).toMatchObject([
      { name: 'Cursor', scope: 'read' },
    ]);

    await pickAction(page, 'Cursor', 'Revoke');
    await page
      .getByRole('dialog', { name: 'Revoke “Cursor”?' })
      .getByRole('button', { name: 'Revoke' })
      .click();

    await expect(tokens.getByText(/^No tokens yet/)).toBeVisible();
    expect(await tokensOf(db, visitor.email)).toEqual([]);
  });
});
