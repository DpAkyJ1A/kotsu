import { randomUUID } from 'node:crypto';

import { type BrowserContext, expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { userSettings } from '@/server/db/schema/settings';
import { item, shelf } from '@/server/db/schema/shelves';

import { signInWithCode, test, userIdOf } from './fixtures';

const SMALLEST_GAP = 8;
const ONE_LINE_HEIGHT = 44;
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.';

const SCREENS = [
  { width: 320, sidebar: 'open' },
  { width: 1152, sidebar: 'closed' },
  { width: 1440, sidebar: 'open' },
  { width: 1920, sidebar: 'open' },
] as const;

type Screen = (typeof SCREENS)[number];

test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'Sets its own widths, so one engine is enough',
);

test('the doc bar parts keep apart at every width', async ({
  page,
  context,
  db,
  visitor,
}) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
  const docId = await seedACrowdedRussianDoc(db, visitor.email);
  await page.close();

  const problems: string[] = [];
  for (const screen of SCREENS) {
    const opened = await openTheDoc(context, docId, screen);
    for (const [state, enter] of STATES) {
      await enter(opened);
      for (const problem of await crowdingIn(opened))
        problems.push(`${String(screen.width)} ${state}: ${problem}`);
    }
    await opened.close();
  }

  expect(problems).toEqual([]);
});

const STATES: [string, (page: Page) => Promise<void>][] = [
  ['saved', stayAsOpened],
  ['find', openTheFindBar],
  ['not saved', failTheNextSave],
];

async function stayAsOpened(page: Page) {
  await expect(saveStatusOf(page)).toBeVisible();
}

function saveStatusOf(page: Page) {
  return page.locator('[data-slot=doc-bar]').getByRole('status');
}

async function openTheFindBar(page: Page) {
  await page.keyboard.press('ControlOrMeta+F');
  await page.keyboard.type('lorem ipsum dolor consectetur');
  await expect(page.locator('[data-slot=find-bar]')).toBeVisible();
}

async function failTheNextSave(page: Page) {
  await page.keyboard.press('Escape');
  await page.route('**/docs/**', (route) =>
    route.request().method() === 'POST' &&
    route.request().headers()['next-action']
      ? route.abort()
      : route.fallback(),
  );
  await page.locator('.tiptap').click();
  await page.keyboard.type('!');
  await expect(saveStatusOf(page)).toContainText('Не сохранено');
}

async function openTheDoc(
  context: BrowserContext,
  docId: string,
  screen: Screen,
) {
  await context.addCookies([
    { name: 'sidebar', value: screen.sidebar, url: 'http://localhost:5687' },
  ]);
  const page = await context.newPage();
  await page.setViewportSize({ width: screen.width, height: 900 });
  await page.goto(`/docs/${docId}`);
  await expect(page.locator('.tiptap')).toBeVisible();
  return page;
}

async function seedACrowdedRussianDoc(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  await db
    .update(userSettings)
    .set({ locale: 'ru' })
    .where(eq(userSettings.userId, userId));
  const [spanish] = await db
    .insert(shelf)
    .values({
      userId,
      name: 'Испанский язык и всё про него',
      color: 'violet',
      position: 'a0',
    })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const [doc] = await db
    .insert(item)
    .values({
      userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Неправильные глаголы прошедшего времени и упражнения',
      position: 'a0',
      plainText: LOREM,
      sizeBytes: 520_000,
      content: {
        type: 'doc',
        content: [
          heading(1, 'A very long first heading that goes on'),
          ...Array.from({ length: 12 }, (_, i) =>
            i % 4 === 1 ? cardOf('Вопрос') : line(LOREM),
          ),
          heading(2, 'Second heading'),
        ],
      },
    })
    .returning({ id: item.id });
  if (!doc) throw new Error('No doc');
  return doc.id;
}

function line(text: string) {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function heading(level: number, text: string) {
  return {
    type: 'heading',
    attrs: { level },
    content: [{ type: 'text', text }],
  };
}

function cardOf(question: string) {
  return {
    type: 'details',
    attrs: { blockId: randomUUID() },
    content: [
      { type: 'detailsSummary', content: [{ type: 'text', text: question }] },
      { type: 'detailsContent', content: [line('Ответ')] },
    ],
  };
}

function crowdingIn(page: Page) {
  return page.evaluate(
    ({ smallestGap, oneLineHeight }) => {
      const bar = document.querySelector('[data-slot=doc-bar]');
      if (!bar) return ['no doc bar'];
      const shown = (el: Element | null | undefined) => {
        if (!el) return null;
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 ? box : null;
      };
      const parts = {
        place:
          shown(bar.querySelector('nav ol li:last-child')) ??
          shown(bar.querySelector('header a')),
        middle:
          shown(bar.querySelector('[data-slot=find-bar]')) ??
          shown(bar.querySelector('[data-slot=toolbar]')),
        end: shown(bar.querySelector(':scope > div:has(> [role=status])')),
      };
      const problems: string[] = [];
      const entries = Object.entries(parts);
      for (const [i, [nameA, a]] of entries.entries())
        for (const [nameB, b] of entries.slice(i + 1)) {
          if (!a || !b) continue;
          const shareARow = a.top < b.bottom && b.top < a.bottom;
          const tooClose =
            a.left < b.right + smallestGap && b.left < a.right + smallestGap;
          if (shareARow && tooClose) problems.push(`${nameA} crowds ${nameB}`);
        }
      for (const [name, box] of entries)
        if (box && box.right > window.innerWidth + 0.5)
          problems.push(`${name} goes past the window`);
      if (parts.middle && parts.middle.height > oneLineHeight)
        problems.push('the middle wraps');
      const root = document.documentElement;
      if (root.scrollWidth > root.clientWidth + 0.5)
        problems.push('the page scrolls sideways');
      return problems;
    },
    { smallestGap: SMALLEST_GAP, oneLineHeight: ONE_LINE_HEIGHT },
  );
}
