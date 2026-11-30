import { useState, useSyncExternalStore } from 'react';

import { optionsOf, type PracticeOptions } from '../core/options';

const STORAGE_KEY = 'kotsu.practice.options';

const subscribers = new Set<() => void>();

export function usePracticeOptions() {
  const stored = optionsOf(
    useSyncExternalStore(subscribe, readStored, () => null),
  );
  const [loaded, setLoaded] = useState<PracticeOptions | null>(null);

  function change(patch: Partial<PracticeOptions>) {
    if (loaded) setLoaded({ ...loaded, ...patch });
    else store({ ...optionsOf(readStored()), ...patch });
  }

  return { options: loaded ?? stored, change, load: setLoaded };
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
