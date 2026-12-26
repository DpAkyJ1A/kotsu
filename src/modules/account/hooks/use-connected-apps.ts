import { ConnectedApp } from '../core/connected-app';
import { createListStore } from './list-store';

export const {
  useList: useConnectedApps,
  reload: reloadConnectedApps,
  retry: retryConnectedApps,
} = createListStore('/api/connected-apps', ConnectedApp);
