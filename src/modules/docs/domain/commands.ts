import 'server-only';

import { randomUUID } from 'node:crypto';

import type { JSONContent } from '@tiptap/core';
import { and, eq, sql } from 'drizzle-orm';

import { syncCards } from '@/modules/cards/api';
import { createItem, hasRoomForBody, type Item } from '@/modules/shelves/api';
import type { Ctx } from '@/server/ctx/load-ctx';
import { item } from '@/server/db/schema/shelves';
import { AppError, command } from '@/server/domain';
import { lockUserWrites } from '@/server/lock-user-writes';

import { withBlocksAppended } from '../core/append-blocks';
import { byteLengthOf } from '../core/byte-length';
import { cardNodesIn, cardsInDoc } from '../core/cards-in-doc';
import {
  type Appended,
  AppendMarkdownInput,
  CreateCardsInput,
  CreateDocFromMarkdownInput,
  type DocSave,
  type SavedDoc,
  SaveDocInput,
} from '../core/doc';
import { cardBlocks, markdownToDoc } from '../core/markdown/markdown-to-doc';
import { MarkdownTooDeep } from '../core/markdown/too-deep';
import { plainTextOf } from '../core/plain-text';
import { LARGEST_DOC_BYTES } from '../core/save-limits';
import { ownDoc } from './own-doc';

const PROGRAM_LIMIT_EXCEEDED = '54000';

export const saveDoc = command.tx(
  SaveDocInput,
  async (ctx, save): Promise<SavedDoc> => {
    const sizeBytes = byteLengthOf(JSON.stringify(save.content));
    if (sizeBytes > LARGEST_DOC_BYTES) throw new AppError('LIMIT');
    const cards = cardsInDoc(save.content);
    if (!cards) throw new AppError('VALIDATION');
    await lockUserWrites(ctx);
    const saved = await writeBody(ctx, save, sizeBytes);
    if (!saved) throw new AppError(await refusalOf(ctx, save));
    await syncCards(ctx, save.id, cards);
    return saved;
  },
);

export const createDocFromMarkdown = command.tx(
  CreateDocFromMarkdownInput,
  async (ctx, { shelfId, title, markdown }): Promise<Item & Appended> => {
    const doc = await createItem(ctx, { shelfId, kind: 'doc', title });
    const appended = await appendBlocks(ctx, doc.id, blocksOf(markdown));
    return { ...doc, ...appended };
  },
);

export const appendMarkdown = command.tx(
  AppendMarkdownInput,
  async (ctx, { id, markdown }): Promise<Appended> =>
    appendBlocks(ctx, id, blocksOf(markdown)),
);

export const createCards = command.tx(
  CreateCardsInput,
  async (ctx, { itemId, cards }): Promise<Appended> =>
    appendBlocks(
      ctx,
      itemId,
      readOrLimit(() => cardBlocks(cards, { newId: randomUUID })),
    ),
);

function blocksOf(markdown: string) {
  return readOrLimit(
    () => markdownToDoc(markdown, { newId: randomUUID }).content ?? [],
  );
}

function readOrLimit(read: () => JSONContent[]) {
  try {
    return read();
  } catch (error) {
    if (error instanceof MarkdownTooDeep) {
      throw new AppError('LIMIT', { cause: error });
    }
    throw error;
  }
}

async function appendBlocks(
  ctx: Ctx,
  id: string,
  blocks: JSONContent[],
): Promise<Appended> {
  await lockUserWrites(ctx);
  const [doc] = await ctx.db
    .select({
      content: sql<JSONContent | null>`${item.content}`,
      version: item.version,
    })
    .from(item)
    .where(ownDoc(ctx, id))
    .for('update');
  if (!doc) throw new AppError('NOT_FOUND');
  await saveDoc(ctx, {
    id,
    version: doc.version,
    content: withBlocksAppended(doc.content, blocks),
  });
  return { cards: cardNodesIn({ type: 'doc', content: blocks }).length };
}

async function writeBody(
  ctx: Ctx,
  { id, version, content }: DocSave,
  sizeBytes: number,
) {
  try {
    const [saved] = await ctx.db
      .update(item)
      .set({
        content,
        plainText: plainTextOf(content),
        sizeBytes,
        version: sql`${item.version} + 1`,
      })
      .where(
        and(
          ownDoc(ctx, id),
          eq(item.version, version),
          hasRoomForBody(ctx, sizeBytes),
        ),
      )
      .returning({ version: item.version });
    return saved;
  } catch (error) {
    if (isOverAPostgresLimit(error))
      throw new AppError('LIMIT', { cause: error });
    throw error;
  }
}

function isOverAPostgresLimit(error: unknown) {
  return (
    error instanceof Error &&
    error.cause instanceof Error &&
    'code' in error.cause &&
    error.cause.code === PROGRAM_LIMIT_EXCEEDED
  );
}

async function refusalOf(ctx: Ctx, { id, version }: DocSave) {
  const [found] = await ctx.db
    .select({ version: item.version })
    .from(item)
    .where(ownDoc(ctx, id));
  if (!found) return 'NOT_FOUND';
  return found.version === version ? 'STORAGE_FULL' : 'CONFLICT';
}
