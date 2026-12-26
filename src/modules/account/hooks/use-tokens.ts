import { ApiToken } from '../core/api-token';
import { createListStore } from './list-store';

export const {
  useList: useTokens,
  reload: reloadTokens,
  retry: retryTokens,
} = createListStore('/api/tokens', ApiToken);
