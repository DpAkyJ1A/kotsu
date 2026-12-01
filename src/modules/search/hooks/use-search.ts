import { useEffect, useState } from 'react';
import { z } from 'zod';

import { SearchResults } from '../core/search';

export type Found =
  | { status: 'idle' }
  | { status: 'searching'; results: SearchResults | null }
  | { status: 'ready'; results: SearchResults }
  | { status: 'failed' };

type Answer = { q: string; results: SearchResults | null };

export const SEARCH_DELAY_MS = 150;

const ANSWER = z.object({ ok: z.literal(true), data: SearchResults });

export function useSearch(query: string): Found {
  const q = query.trim();
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (!q) return;
    const request = new AbortController();
    const timer = setTimeout(() => {
      void resultsFor(q, request.signal).then((results) => {
        if (!request.signal.aborted) setAnswer({ q, results });
      });
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [q]);

  return foundFrom(q, answer);
}

function foundFrom(q: string, answer: Answer | null): Found {
  if (!q) return { status: 'idle' };
  if (answer?.q !== q) {
    return { status: 'searching', results: answer?.results ?? null };
  }
  return answer.results
    ? { status: 'ready', results: answer.results }
    : { status: 'failed' };
}

async function resultsFor(q: string, signal: AbortSignal) {
  try {
    const response = await fetch(`/api/search?${new URLSearchParams({ q })}`, {
      signal,
    });
    const answer = ANSWER.safeParse(await response.json());
    return answer.success ? answer.data.data : null;
  } catch {
    return null;
  }
}
