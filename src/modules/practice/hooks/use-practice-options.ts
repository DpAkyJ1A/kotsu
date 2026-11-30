import { useSyncExternalStore } from 'react';

import { optionsOf, type PracticeOptions } from '../core/options';

const STORAGE_KEY = 'kotsu.practice.options';

const subscribers = new Set<() => void>();

export function usePracticeOptions() {
  const options = optionsOf(
    useSyncExternalStore(subscribe, readStored, () => null),
  );

  function change(patch: Partial<PracticeOptions>) {
    store({ ...optionsOf(readStored()), ...patch });
  }

  return { options, change };
}

function store(options: PracticeOptions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {
    return;
  }
  for (const notify of subscribers) notify();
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
    return null;
  }
}
