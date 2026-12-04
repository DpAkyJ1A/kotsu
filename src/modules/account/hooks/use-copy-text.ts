import { useTranslations } from 'next-intl';

import { toast } from '@/ui/toast';

export function useCopyText() {
  const t = useTranslations('settings.assistants');

  return (text: string) => {
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => toast(t('copied')),
        () => toast.error(t('copyFailed')),
      );
  };
}
