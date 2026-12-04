import { useSyncExternalStore } from 'react';
import { z } from 'zod';

import { type ApiToken, ApiTokenList } from '../core/api-token';

type Tokens =
  | { status: 'loading' }
  | { status: 'ready'; tokens: ApiToken[] }
  | { status: 'failed' };

const LOADING: Tokens = { status: 'loading' };

const ANSWER = z.object({ ok: z.literal(true), data: ApiTokenList });

const subscribers = new Set<() => void>();
let tokens: Tokens = LOADING;
let latestRequest = 0;

export function useTokens() {
  return useSyncExternalStore(subscribe, readTokens, readLoading);
}

export function retryTokens() {
  tokens = LOADING;
  notifySubscribers();
  void reloadTokens();
}

export async function reloadTokens() {
  if (subscribers.size === 0) return;
  const request = ++latestRequest;
  const list = await fetchTokens();
  if (request !== latestRequest) return;
  tokens = list ? { status: 'ready', tokens: list } : { status: 'failed' };
  notifySubscribers();
}

function notifySubscribers() {
  for (const notify of subscribers) notify();
}

function subscribe(onChange: () => void) {
  subscribers.add(onChange);
  if (subscribers.size === 1) void reloadTokens();
  return () => {
    subscribers.delete(onChange);
    if (subscribers.size === 0) forget();
  };
}

function forget() {
  tokens = LOADING;
  latestRequest++;
}

function readTokens() {
  return tokens;
}

function readLoading() {
  return LOADING;
}

async function fetchTokens() {
  try {
    const response = await fetch('/api/tokens');
    const answer = ANSWER.safeParse(await response.json());
    return answer.success ? answer.data.data : null;
  } catch {
    return null;
  }
}
