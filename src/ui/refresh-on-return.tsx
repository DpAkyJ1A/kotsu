'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export const MIN_GAP_BETWEEN_REFRESHES_MS = 10_000;

export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(
    () =>
      refreshOnReturn(() => {
        router.refresh();
      }),
    [router],
  );
  return null;
}

function refreshOnReturn(refresh: () => void) {
  let lastRefreshAt = -Infinity;

  function handleReturn() {
    if (document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (now - lastRefreshAt < MIN_GAP_BETWEEN_REFRESHES_MS) return;
    lastRefreshAt = now;
    refresh();
  }

  document.addEventListener('visibilitychange', handleReturn);
  window.addEventListener('focus', handleReturn);
  return () => {
    document.removeEventListener('visibilitychange', handleReturn);
    window.removeEventListener('focus', handleReturn);
  };
}
