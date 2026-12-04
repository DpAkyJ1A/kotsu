import { useSyncExternalStore } from 'react';

import { type AssistantId, assistantIdOf } from '../core/mcp-setup';

const STORAGE_KEY = 'kotsu.account.assistant';

const subscribers = new Set<() => void>();

let chosenHere: string | null = null;

export function useChosenAssistant() {
  const stored = useSyncExternalStore(subscribe, readStored, () => null);
  return [assistantIdOf(stored), chooseAssistant] as const;
}

function chooseAssistant(id: AssistantId) {
  chosenHere = id;
  writeStored(id);
  for (const notify of subscribers) notify();
}

function writeStored(id: AssistantId) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    return;
  }
}

function subscribe(onChange: () => void) {
  subscribers.add(onChange);
  addEventListener('storage', onChange);
  return () => {
    subscribers.delete(onChange);
    removeEventListener('storage', onChange);
  };
}

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return chosenHere;
  }
}
