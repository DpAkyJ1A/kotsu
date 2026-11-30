import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';
import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { card } from '@/server/db/schema/cards';
import {
  practiceSession,
  practiceSessionCard,
} from '@/server/db/schema/practice';
import { item, shelf } from '@/server/db/schema/shelves';

import { signInWithCode, test, userIdOf } from './fixtures';

test.use({ locale: 'en-US' });

test.skip(
  ({ browserName, baseURL }) =>
    browserName === 'webkit' && baseURL?.startsWith('http://') === true,
  'WebKit drops the Secure session cookie on plain http, as the local and CI servers are',
);

const DECK = [
  {
    front: 'la cocina',
    frontMarkdown: '<span data-color="blue">la cocina</span>',
    back: '<span data-color="green">the kitchen</span>\n\n<img src="x" onerror="document.title = \'hacked\'">\n',
    status: 'new',
  },
  {
    front: 'el horno',
    frontMarkdown: 'el horno',
    back: 'the oven\n',
    status: 'review',
  },
  {
    front: 'la nevera',
    frontMarkdown: 'la nevera',
    back: 'the fridge\n',
    status: 'new',
  },
] as const;

test.beforeEach(async ({ page, visitor }) => {
  await signInWithCode(page, visitor);
  await expect(page).toHaveURL('/calendar');
});

async function seedSession(db: NodePgDatabase, email: string) {
  const userId = await userIdOf(db, email);
  const [spanish] = await db
    .insert(shelf)
    .values({ userId, name: 'Spanish', color: 'amber', position: 'a0' })
    .returning({ id: shelf.id });
  if (!spanish) throw new Error('No shelf');
  const [kitchen] = await db
    .insert(item)
    .values({
      userId,
      shelfId: spanish.id,
      kind: 'doc',
      title: 'Kitchen',
      position: 'a0',
    })
    .returning({ id: item.id });
  if (!kitchen) throw new Error('No doc');
  const cards = await db
    .insert(card)
    .values(
      DECK.map((each, position) => ({
        userId,
        itemId: kitchen.id,
        blockId: randomUUID(),
        position,
        ...each,
      })),
    )
    .returning({ id: card.id, position: card.position });
  const [session] = await db
    .insert(practiceSession)
    .values({ userId })
    .returning({ id: practiceSession.id });
  if (!session) throw new Error('No session');
  await db.insert(practiceSessionCard).values(
    cards.map(({ id, position }) => ({
      sessionId: session.id,
      position,
      userId,
      cardId: id,
    })),
  );
  return session.id;
}

async function answerOf(
  db: NodePgDatabase,
  sessionId: string,
  position: number,
) {
  const [answered] = await db
    .select({ result: practiceSessionCard.result, status: card.status })
    .from(practiceSessionCard)
    .innerJoin(card, eq(card.id, practiceSessionCard.cardId))
    .where(
      and(
        eq(practiceSessionCard.sessionId, sessionId),
        eq(practiceSessionCard.position, position),
      ),
    );
  return answered;
}

function sideOf(page: Page, side: 'front' | 'back') {
  return page.locator(`[data-side="${side}"]`);
}

async function expectTurnedTo(page: Page, side: 'front' | 'back') {
  const other = side === 'front' ? 'back' : 'front';
  await expect(sideOf(page, side)).toHaveAttribute('aria-hidden', 'false');
  await expect(sideOf(page, other)).toHaveAttribute('aria-hidden', 'true');
  await expect(sideOf(page, side)).toBeFocused();
}

function questionOf(page: Page) {
  return page.getByRole('main').getByRole('heading', { level: 2 });
}

test('answers with the keys, turns the card with Space or a click to its coloured answer, and steps back with ⌘Z', async ({
  page,
  db,
  visitor,
}) => {
  const sessionId = await seedSession(db, visitor.email);
  await page.goto(`/practice/${sessionId}`);
  await expect(page.getByText('1 of 3')).toBeVisible();
  await expect(questionOf(page)).toHaveText('la cocina');
  await expect(
    sideOf(page, 'front').getByText('Spanish · Kitchen'),
  ).toBeVisible();
  await expect(questionOf(page).getByText('la cocina')).toHaveClass(
    /text-ink-blue/,
  );

  await expectTurnedTo(page, 'front');
  await page.keyboard.press('Space');
  await expectTurnedTo(page, 'back');
  await expect(page.getByText('the kitchen')).toHaveClass(/text-ink-green/);
  await expect(page.getByText('<img src="x"', { exact: false })).toBeVisible();
  await expect(page.locator('main img')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expectTurnedTo(page, 'front');
  await sideOf(page, 'front').click();
  await expectTurnedTo(page, 'back');
  await sideOf(page, 'back').click();
  await expectTurnedTo(page, 'front');

  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Got it · la cocina')).toBeVisible();
  await expect(questionOf(page)).toHaveText('el horno');
  await expect(page.getByText('2 of 3')).toBeVisible();
  await expect
    .poll(() => answerOf(db, sessionId, 0))
    .toEqual({ result: 'got_it', status: 'got_it' });

  await page.keyboard.press('ArrowLeft');
  await expect(questionOf(page)).toHaveText('la nevera');
  await expect
    .poll(() => answerOf(db, sessionId, 1))
    .toEqual({ result: 'review', status: 'review' });

  await page.keyboard.press('ControlOrMeta+z');
  await expect(questionOf(page)).toHaveText('el horno');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(questionOf(page)).toHaveText('la cocina');
  await expect(page.getByText('1 of 3')).toBeVisible();
  await expect
    .poll(() => answerOf(db, sessionId, 0))
    .toEqual({ result: null, status: 'new' });
  await expect
    .poll(() => answerOf(db, sessionId, 1))
    .toEqual({ result: null, status: 'review' });

  await page.keyboard.press('ArrowUp');
  await expect(questionOf(page)).toHaveText('el horno');
  await expect
    .poll(() => answerOf(db, sessionId, 0))
    .toEqual({ result: 'skip', status: 'new' });
  await expect(page).not.toHaveTitle('hacked');
});

test('answers with the buttons, undoes from the toast and finishes the session', async ({
  page,
  db,
  visitor,
}) => {
  const sessionId = await seedSession(db, visitor.email);
  await page.goto(`/practice/${sessionId}`);

  await page.getByRole('button', { name: 'Show answer' }).click();
  await expectTurnedTo(page, 'back');
  await expect(page.getByText('the kitchen')).toBeVisible();
  await page.getByRole('button', { name: 'Review' }).click();
  await expect(questionOf(page)).toHaveText('el horno');
  await page
    .getByRole('region', { name: 'Notifications' })
    .getByRole('button', { name: 'Undo' })
    .click();
  await expect(questionOf(page)).toHaveText('la cocina');
  await expect
    .poll(() => answerOf(db, sessionId, 0))
    .toEqual({ result: null, status: 'new' });

  await page.getByRole('button', { name: 'Got it' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Review' }).click();
  await expect(page.getByText('Session done')).toBeVisible();
  await expect(page.getByText('3 cards')).toBeVisible();
  await expect
    .poll(() => answerOf(db, sessionId, 2))
    .toEqual({ result: 'review', status: 'review' });

  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page).toHaveURL('/practice');
  const [finished] = await db
    .select({ finishedAt: practiceSession.finishedAt })
    .from(practiceSession)
    .where(eq(practiceSession.id, sessionId));
  expect(finished?.finishedAt).not.toBeNull();
});
