import { z } from 'zod';

const DOC_PATH = /^\/docs\/([^/?#]+)$/;

export function docPath(id: string) {
  return `/docs/${id}` as const;
}

export function docIdIn(path: string) {
  const id = DOC_PATH.exec(path)?.[1];
  return id !== undefined && z.uuid().safeParse(id).success ? id : null;
}
