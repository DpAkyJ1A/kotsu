import { useTranslations } from 'next-intl';

import { toast } from '@/ui/toast';

import { regenerateTokenAction } from '../actions';
import { reloadTokens } from './use-tokens';

export function useRegenerateToken() {
  const t = useTranslations('errors');

  return async function regenerateToken(id: string) {
    const result = await regenerateTokenAction({ id }).catch(() => null);
    void reloadTokens();
    if (result?.ok) return result.data.raw;
    toast.error(t(result?.error.code ?? 'INTERNAL'));
    return null;
  };
}
