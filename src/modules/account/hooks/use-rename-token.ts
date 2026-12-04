import { useActionMutation } from '@/ui/use-action-mutation';

import { renameTokenAction } from '../actions';
import { reloadTokens } from './use-tokens';

export function useRenameToken() {
  const rename = useActionMutation(renameTokenAction);

  return async function renameToken(id: string, name: string) {
    const isRenamed = await rename({ id, name });
    void reloadTokens();
    return isRenamed;
  };
}
