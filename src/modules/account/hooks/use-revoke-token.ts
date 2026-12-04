import { useActionMutation } from '@/ui/use-action-mutation';

import { revokeTokenAction } from '../actions';
import { reloadTokens } from './use-tokens';

export function useRevokeToken() {
  const revoke = useActionMutation(revokeTokenAction);

  return async function revokeToken(id: string) {
    const isRevoked = await revoke({ id });
    void reloadTokens();
    return isRevoked;
  };
}
