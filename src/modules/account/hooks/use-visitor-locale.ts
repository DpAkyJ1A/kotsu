import type { Locale } from 'next-intl';
import { startTransition, useOptimistic } from 'react';

import { pickVisitorLocaleAction } from '../actions';

export function useVisitorLocale(saved: Locale) {
  const [shown, setShown] = useOptimistic(saved);

  function pick(locale: Locale) {
    if (locale === shown) return;
    startTransition(async () => {
      setShown(locale);
      await pickVisitorLocaleAction(locale);
    });
  }

  return { shown, pick };
}
