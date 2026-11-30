import { useTranslations } from 'next-intl';

import { docPath } from '@/lib/doc-path';
import { toast } from '@/ui/toast';

import type { AnchorToCopy } from '../core/anchor-at-the-caret';

export function useCopyLink(docId: string) {
  const t = useTranslations('docs.link');

  return ({ anchor, text }: AnchorToCopy) => {
    const address = new URL(docPath(docId, anchor), window.location.origin);
    void copied(address.href, text).then(
      () => toast(t('copied')),
      () => toast.error(t('copyFailed')),
    );
  };
}

async function copied(address: string, text: string) {
  if (typeof ClipboardItem === 'undefined') {
    return navigator.clipboard.writeText(address);
  }
  const link = document.createElement('a');
  link.href = address;
  link.textContent = text || address;
  return navigator.clipboard.write([
    new ClipboardItem({
      'text/plain': new Blob([address], { type: 'text/plain' }),
      'text/html': new Blob([link.outerHTML], { type: 'text/html' }),
    }),
  ]);
}
