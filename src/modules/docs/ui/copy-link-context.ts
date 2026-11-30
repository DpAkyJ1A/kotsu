import { createContext } from 'react';

import type { AnchorToCopy } from '../core/anchor-at-the-caret';

export const CopyLinkContext = createContext<
  ((anchor: AnchorToCopy) => void) | null
>(null);
