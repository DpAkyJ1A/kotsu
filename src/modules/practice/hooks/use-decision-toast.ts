import { useTranslations } from 'next-intl';

import { toast } from '@/ui/toast';

import type { Decision } from '../core/deck';

const DECISION_TOAST = 'practice-decision';

export function useDecisionToast() {
  const t = useTranslations('practice');

  return {
    show: (decision: Decision, onUndo: () => void) => {
      const { result, front } = decision;
      const message = t('decided', { result, front });
      const options = {
        id: DECISION_TOAST,
        action: { label: t('undo'), onClick: onUndo },
      };
      if (result === 'got_it') toast.success(message, options);
      else toast(message, options);
    },
    hide: () => {
      toast.dismiss(DECISION_TOAST);
    },
  };
}
