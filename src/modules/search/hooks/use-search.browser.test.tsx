import { afterEach, expect, test, vi } from 'vitest';
import { renderHook } from 'vitest-browser-react';

import { NO_RESULTS, type SearchResults } from '../core/search';
import { SEARCH_DELAY_MS, useSearch } from './use-search';

const VERBS: SearchResults = {
  ...NO_RESULTS,
  shelves: [{ id: 'shelf-1', name: 'Spanish verbs', color: 'violet' }],
};

const PHRASES: SearchResults = {
  ...NO_RESULTS,
  shelves: [{ id: 'shelf-2', name: 'Spanish phrases', color: 'teal' }],
};

afterEach(() => {
  vi.restoreAllMocks();
});

function answering(results: Record<string, SearchResults>) {
  return vi.spyOn(window, 'fetch').mockImplementation((input) => {
    const url = input instanceof Request ? input.url : input;
    const q = new URL(url, window.location.href).searchParams.get('q');
    const data = results[q ?? ''];
    return Promise.resolve(
      Response.json(
        data ? { ok: true, data } : { ok: false, error: { code: 'INTERNAL' } },
      ),
    );
  });
}

function searching(query: string) {
  return renderHook(
    (props?: { query: string }) => useSearch(props?.query ?? ''),
    {
      initialProps: { query },
    },
  );
}

test('an empty query, or one of spaces, stays idle and asks the server nothing', async () => {
  const fetch = answering({});
  const { result, rerender } = await searching('');
  await rerender({ query: '   ' });

  await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS * 2));
  expect(result.current).toEqual({ status: 'idle' });
  expect(fetch).not.toHaveBeenCalled();
});

test('asks once, for the last query, after the typing pauses', async () => {
  const fetch = answering({ verbs: VERBS });
  const { result, rerender } = await searching('v');
  await rerender({ query: 've' });
  await rerender({ query: 'verbs ' });

  await expect
    .poll(() => result.current)
    .toEqual({
      status: 'ready',
      results: VERBS,
    });
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledWith('/api/search?q=verbs', expect.anything());
});

test('cancels the request for an older query once the query changes', async () => {
  const fetch = vi
    .spyOn(window, 'fetch')
    .mockImplementationOnce(() => new Promise(() => undefined));
  answering({ phrases: PHRASES });
  const { result, rerender } = await searching('verbs');
  await expect.poll(() => fetch.mock.calls.length).toBe(1);

  await rerender({ query: 'phrases' });

  const signal = fetch.mock.calls[0]?.[1]?.signal;
  expect(signal?.aborted).toBe(true);
  await expect
    .poll(() => result.current)
    .toEqual({
      status: 'ready',
      results: PHRASES,
    });
});

test('never lets a late answer to an older query replace the newer results', async () => {
  let answerVerbs: () => void = () => {
    throw new Error('The first request has not started');
  };
  const fetch = vi.spyOn(window, 'fetch').mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answerVerbs = () => {
          resolve(Response.json({ ok: true, data: VERBS }));
        };
      }),
  );
  answering({ phrases: PHRASES });
  const { result, rerender } = await searching('verbs');
  await expect.poll(() => fetch.mock.calls.length).toBe(1);

  await rerender({ query: 'phrases' });
  await expect.poll(() => result.current.status).toBe('ready');
  answerVerbs();

  await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS));
  expect(result.current).toEqual({ status: 'ready', results: PHRASES });
});

test('keeps the last results on screen while the next ones load', async () => {
  answering({ verbs: VERBS, phrases: PHRASES });
  const { result, rerender } = await searching('verbs');
  await expect.poll(() => result.current.status).toBe('ready');

  await rerender({ query: 'phrases' });

  expect(result.current).toEqual({ status: 'searching', results: VERBS });
  await expect
    .poll(() => result.current)
    .toEqual({
      status: 'ready',
      results: PHRASES,
    });
});

test('fails when the server answers with an error or cannot be reached', async () => {
  answering({});
  const { result, rerender } = await searching('verbs');
  await expect.poll(() => result.current).toEqual({ status: 'failed' });

  vi.spyOn(window, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
  await rerender({ query: 'phrases' });

  expect(result.current).toEqual({ status: 'searching', results: null });
  await expect.poll(() => result.current).toEqual({ status: 'failed' });
});
