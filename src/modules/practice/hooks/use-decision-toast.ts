import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { toast } from '@/ui/toast';

import type { Decision } from '../core/deck';

type ToastId = ReturnType<typeof toast>;

export function useDecisionToast() {
  const t = useTranslations('practice');
  const shown = useRef<ToastId>(null);

  const hide = () => {
    if (shown.current !== null) toast.dismiss(shown.current);
    shown.current = null;
  };

  return {
    show: (decision: Decision, onUndo: () => void) => {
      const { result, front } = decision;
      const message = t('decided', { result, front });
      const options = { action: { label: t('undo'), onClick: onUndo } };
      hide();
      shown.current =
        result === 'got_it'
          ? toast.success(message, options)
          : toast(message, options);
    },
    hide,
  };
}
