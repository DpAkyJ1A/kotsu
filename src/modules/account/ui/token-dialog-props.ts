import type { ApiToken } from '../core/api-token';

export type TokenDialogProps = {
  token: Pick<ApiToken, 'id' | 'name'>;
  isOpen: boolean;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
};
