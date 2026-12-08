'use client';

import type { ReactNode } from 'react';

import type { Item } from '../core/item';
import { useItems } from '../hooks/use-items';
import { DocMenu } from './doc-menu';

type DocPageMenuProps = {
  doc: Item;
  pageItems?: ReactNode;
  viewItems?: ReactNode;
  onFind: () => void;
};

export function DocPageMenu({
  doc: savedDoc,
  pageItems,
  viewItems,
  onFind,
}: DocPageMenuProps) {
  const { existing } = useItems();
  const doc = existing.find(({ id }) => id === savedDoc.id) ?? savedDoc;

  return (
    <DocMenu
      doc={doc}
      pageItems={pageItems}
      viewItems={viewItems}
      onFind={onFind}
    />
  );
}
