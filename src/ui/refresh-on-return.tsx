'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export const MIN_GAP_BETWEEN_REFRESHES_MS = 3_000;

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

export function refreshOnReturn(refresh: () => void) {
  let isAway = false;
  let lastRefreshAt = -Infinity;
  let trailingRefresh: ReturnType<typeof setTimeout> | undefined;

  function leave() {
    isAway = true;
  }

  function handleVisibility() {
    if (document.visibilityState === 'hidden') leave();
    else handleReturn();
  }

  function handleReturn() {
    if (!isAway || document.visibilityState === 'hidden') return;
    isAway = false;
    if (trailingRefresh !== undefined) return;
    const wait = msUntilNextRefresh();
    if (wait <= 0) refreshNow();
    else trailingRefresh = setTimeout(refreshUnlessAway, wait);
  }

  function msUntilNextRefresh() {
    const sinceLast = Date.now() - lastRefreshAt;
    return Math.min(
      MIN_GAP_BETWEEN_REFRESHES_MS - sinceLast,
      MIN_GAP_BETWEEN_REFRESHES_MS,
    );
  }

  function refreshUnlessAway() {
    trailingRefresh = undefined;
    if (!isAway) refreshNow();
  }

  function refreshNow() {
    lastRefreshAt = Date.now();
    refresh();
  }

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('blur', leave);
  window.addEventListener('focus', handleReturn);
  return () => {
    clearTimeout(trailingRefresh);
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('blur', leave);
    window.removeEventListener('focus', handleReturn);
  };
}
