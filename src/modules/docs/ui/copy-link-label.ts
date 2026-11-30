import type { AnchorToCopy } from '../core/anchor-at-the-caret';

export function copyLinkLabelOf({ anchor }: AnchorToCopy) {
  return anchor.quote ? 'copyLinkToSelection' : 'copyLinkToBlock';
}
