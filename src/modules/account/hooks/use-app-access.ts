import { startTransition, useOptimistic } from 'react';

import type { TokenScope } from '@/lib/token-scopes';
import { useActionMutation } from '@/ui/use-action-mutation';

import { changeAppAccessAction } from '../actions';
import type { ConnectedApp } from '../core/connected-app';
import { reloadConnectedApps, updateConnectedApps } from './use-connected-apps';

export function useAppAccess({
  id,
  scope,
}: Pick<ConnectedApp, 'id' | 'scope'>) {
  const changeAccess = useActionMutation(changeAppAccessAction);
  const [shown, setShown] = useOptimistic(scope);

  function pick(picked: TokenScope) {
    if (picked === shown) return;
    startTransition(async () => {
      setShown(picked);
      const isChanged = await changeAccess({ id, scope: picked });
      if (isChanged) {
        updateConnectedApps((apps) =>
          apps.map((app) => (app.id === id ? { ...app, scope: picked } : app)),
        );
      }
      void reloadConnectedApps();
    });
  }

  return { shown, pick };
}
