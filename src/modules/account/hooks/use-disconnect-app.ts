import { useActionMutation } from '@/ui/use-action-mutation';

import { disconnectAppAction } from '../actions';
import { reloadConnectedApps } from './use-connected-apps';

export function useDisconnectApp() {
  const disconnect = useActionMutation(disconnectAppAction);

  return async function disconnectApp(id: string) {
    const isDisconnected = await disconnect({ id });
    void reloadConnectedApps();
    return isDisconnected;
  };
}
