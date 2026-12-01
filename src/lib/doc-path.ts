import { z } from 'zod';

const DOC_PATH = /^\/docs\/([^/?#]+)(?:(#.*))?$/;
const ANCHOR = /^#([^~]+)(?:~(.+))?$/;

export type Anchor = { blockId: string; quote?: string };

export function docPath(id: string, anchor?: Anchor | null) {
  return `/docs/${id}${anchor ? hashOf(anchor) : ''}` as const;
}

export function docFindPath(id: string, q: string) {
  return `/docs/${id}?${new URLSearchParams({ q })}` as const;
}

export function docLinkIn(path: string) {
  const [, docId, hash] = DOC_PATH.exec(path) ?? [];
  if (!isId(docId)) return null;
  if (hash === undefined) return { docId, anchor: null };
  const anchor = anchorIn(hash);
  return anchor && { docId, anchor };
}

export function docIdIn(path: string) {
  return docLinkIn(path)?.docId ?? null;
}

export function anchorIn(hash: string): Anchor | null {
  const [, blockId, quote] = ANCHOR.exec(hash) ?? [];
  if (!isId(blockId)) return null;
  if (quote === undefined) return { blockId };
  const words = decoded(quote);
  return words ? { blockId, quote: words } : null;
}

function hashOf({ blockId, quote }: Anchor) {
  return quote ? `#${blockId}~${encodeURIComponent(quote)}` : `#${blockId}`;
}

function isId(text: string | undefined): text is string {
  return text !== undefined && z.uuid().safeParse(text).success;
}

function decoded(quote: string) {
  try {
    return decodeURIComponent(quote);
  } catch {
    return null;
  }
}
