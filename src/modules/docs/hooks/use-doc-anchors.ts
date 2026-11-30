import { useEffect, useState } from 'react';
import { z } from 'zod';

import { DocAnchor } from '../core/doc-anchors';

export type Loaded<Value> =
  | { status: 'loading' }
  | { status: 'ready'; value: Value }
  | { status: 'failed' };

const LOADING = { status: 'loading' } as const;
const FAILED = { status: 'failed' } as const;

const ANCHORS = z.array(DocAnchor);
const ONE_ANCHOR = DocAnchor.nullable();

export function useDocAnchors(docId: string | null) {
  return useAnswer(docId && `/api/docs/${docId}/anchors`, ANCHORS);
}

export function useDocAnchor(docId: string | null, blockId: string) {
  return useAnswer(
    docId && `/api/docs/${docId}/anchors/${blockId}`,
    ONE_ANCHOR,
  );
}

function useAnswer<Value>(
  path: string | null,
  data: z.ZodType<Value>,
): Loaded<Value> {
  const [answer, setAnswer] = useState<{
    path: string;
    loaded: Loaded<Value>;
  } | null>(null);

  useEffect(() => {
    if (path === null) return;
    let isWanted = true;
    void loadedFrom(path, data).then((loaded) => {
      if (isWanted) setAnswer({ path, loaded });
    });
    return () => {
      isWanted = false;
    };
  }, [path, data]);

  return answer?.path === path ? answer.loaded : LOADING;
}

async function loadedFrom<Value>(
  path: string,
  data: z.ZodType<Value>,
): Promise<Loaded<Value>> {
  try {
    const response = await fetch(path);
    const answer = z
      .object({ ok: z.literal(true), data })
      .safeParse(await response.json());
    return answer.success
      ? { status: 'ready', value: answer.data.data }
      : FAILED;
  } catch {
    return FAILED;
  }
}
