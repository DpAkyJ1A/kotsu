import { useTranslations } from 'next-intl';

import type { TokenScope } from '@/lib/token-scopes';
import { toast } from '@/ui/toast';

import { createTokenAction } from '../actions';
import { MAX_TOKENS } from '../core/api-token';
import { reloadTokens } from './use-tokens';

type NewToken = { name: string; scope: TokenScope };

export function useCreateToken() {
  const t = useTranslations();

  return async function createToken(newToken: NewToken) {
    const result = await createTokenAction(newToken).catch(() => null);
    if (result?.ok) {
      void reloadTokens();
      return result.data.raw;
    }
    const code = result?.error.code ?? 'INTERNAL';
    toast.error(
      code === 'LIMIT'
        ? t('settings.assistants.tooManyTokens', { max: MAX_TOKENS })
        : t(`errors.${code}`),
    );
    return null;
  };
}
