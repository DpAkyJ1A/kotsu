import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { docPath } from '@/lib/doc-path';
import { CommandGroup, CommandItem } from '@/ui/command';
import { FileTextIcon } from '@/ui/icons';

import type { DocAnchor } from '../core/doc-anchors';
import { isAMatch } from '../core/docs-to-link';
import { useDocAnchors } from '../hooks/use-doc-anchors';
import { AnchorIcon } from './anchor-icon';
import type { LinkTarget, OpenedDoc } from './link-picker-rows';

type AnchorRowsProps = {
  doc: OpenedDoc;
  query: string;
  hereAnchors: readonly DocAnchor[];
  onLink: (target: LinkTarget) => void;
};

export function AnchorRows({
  doc,
  query,
  hereAnchors,
  onLink,
}: AnchorRowsProps) {
  const t = useTranslations('docs.link');
  const loaded = useDocAnchors(doc.isHere ? null : doc.id);
  const all = doc.isHere
    ? hereAnchors
    : loaded.status === 'ready'
      ? loaded.value
      : null;
  const anchors = all?.filter(({ text }) => isAMatch(text, query));

  return (
    <>
      {!doc.isHere && query.trim() === '' && (
        <CommandItem
          value="doc"
          onSelect={() => {
            onLink({ href: docPath(doc.id), text: doc.title });
          }}
        >
          <FileTextIcon />
          <span className="truncate">{t('wholeDoc')}</span>
        </CommandItem>
      )}
      {anchors === undefined && (
        <Note>
          {loaded.status === 'failed' ? t('loadFailed') : t('loading')}
        </Note>
      )}
      {anchors?.length === 0 && <Note>{t('noAnchors')}</Note>}
      {anchors && anchors.length > 0 && (
        <CommandGroup heading={t('anchors')}>
          {anchors.map((anchor) => (
            <CommandItem
              key={anchor.blockId}
              value={anchor.blockId}
              onSelect={() => {
                onLink({
                  href: docPath(doc.id, { blockId: anchor.blockId }),
                  text: anchor.text,
                });
              }}
            >
              <AnchorIcon anchor={anchor} />
              <span className="truncate">{anchor.text}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="py-6 text-center text-sm">
      {children}
    </div>
  );
}
