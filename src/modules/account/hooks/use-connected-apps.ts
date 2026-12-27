import { ConnectedApp } from '../core/connected-app';
import { createListStore } from './list-store';

export const {
  useList: useConnectedApps,
  reload: reloadConnectedApps,
  retry: retryConnectedApps,
  update: updateConnectedApps,
} = createListStore('/api/connected-apps', ConnectedApp);
