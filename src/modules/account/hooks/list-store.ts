import { useSyncExternalStore } from 'react';
import { z } from 'zod';

import { refreshOnReturn } from '@/ui/refresh-on-return';

type List<Item> =
  | { status: 'loading' }
  | { status: 'ready'; items: Item[] }
  | { status: 'failed' };

const LOADING = { status: 'loading' } as const;

export function createListStore<Item>(path: string, item: z.ZodType<Item>) {
  const answerSchema = z.object({ ok: z.literal(true), data: z.array(item) });
  const subscribers = new Set<() => void>();
  let list: List<Item> = LOADING;
  let latestRequest = 0;
  let stopWatchingReturns: (() => void) | undefined;

  function useList() {
    return useSyncExternalStore(subscribe, readList, readLoading);
  }

  function retry() {
    list = LOADING;
    notifySubscribers();
    void reload();
  }

  async function reload() {
    if (subscribers.size === 0) return;
    const request = ++latestRequest;
    const items = await fetchItems();
    if (request !== latestRequest) return;
    if (!items && list.status === 'ready') return;
    list = items ? { status: 'ready', items } : { status: 'failed' };
    notifySubscribers();
  }

  function update(change: (items: Item[]) => Item[]) {
    if (list.status !== 'ready') return;
    latestRequest++;
    list = { status: 'ready', items: change(list.items) };
    notifySubscribers();
  }

  function notifySubscribers() {
    for (const notify of subscribers) notify();
  }

  function subscribe(onChange: () => void) {
    subscribers.add(onChange);
    if (subscribers.size === 1) start();
    return () => {
      subscribers.delete(onChange);
      if (subscribers.size === 0) stop();
    };
  }

  function start() {
    void reload();
    stopWatchingReturns = refreshOnReturn(() => void reload());
  }

  function stop() {
    stopWatchingReturns?.();
    list = LOADING;
    latestRequest++;
  }

  function readList() {
    return list;
  }

  function readLoading(): List<Item> {
    return LOADING;
  }

  async function fetchItems() {
    try {
      const response = await fetch(path);
      const answer = answerSchema.safeParse(await response.json());
      return answer.success ? answer.data.data : null;
    } catch {
      return null;
    }
  }

  return { useList, reload, retry, update };
}
