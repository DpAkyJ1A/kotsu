import 'server-only';

import type { JSONContent } from '@tiptap/core';
import { sql } from 'drizzle-orm';

import { cardStatusesIn } from '@/modules/cards/api';
import type { Ctx } from '@/server/ctx/load-ctx';
import { item } from '@/server/db/schema/shelves';
import { AppError, query } from '@/server/domain';

import { type Doc, GetDocAnchorInput, GetDocInput } from '../core/doc';
import { anchorAt, anchorsIn, type DocAnchor } from '../core/doc-anchors';
import { ownDoc } from './own-doc';

const CONTENT = sql<JSONContent | null>`${item.content}`;

export const getDoc = query(GetDocInput, async (ctx, { id }): Promise<Doc> => {
  const [[doc], cardStatuses] = await Promise.all([
    ctx.db
      .select({
        id: item.id,
        content: CONTENT,
        version: item.version,
        sizeBytes: item.sizeBytes,
      })
      .from(item)
      .where(ownDoc(ctx, id)),
    cardStatusesIn(ctx, id),
  ]);
  if (!doc) throw new AppError('NOT_FOUND');
  return { ...doc, cardStatuses };
});

export const getDocAnchors = query(
  GetDocInput,
  async (ctx, { id }): Promise<DocAnchor[]> => {
    const content = await contentOf(ctx, id);
    return content ? anchorsIn(content) : [];
  },
);

export const getDocAnchor = query(
  GetDocAnchorInput,
  async (ctx, { id, blockId }): Promise<DocAnchor | null> => {
    const content = await contentOf(ctx, id);
    return content && anchorAt(content, blockId);
  },
);

async function contentOf(ctx: Ctx, id: string) {
  const [doc] = await ctx.db
    .select({ content: CONTENT })
    .from(item)
    .where(ownDoc(ctx, id));
  if (!doc) throw new AppError('NOT_FOUND');
  return doc.content;
}
