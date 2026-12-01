'use client';

import type { ReactNode } from 'react';

import type { Item } from '../core/item';
import { useItems } from '../hooks/use-items';
import { DocMenu } from './doc-menu';

type DocPageMenuProps = {
  doc: Item;
  pageItems?: ReactNode;
  onFind: () => void;
};

export function DocPageMenu({
  doc: savedDoc,
  pageItems,
  onFind,
}: DocPageMenuProps) {
  const { existing } = useItems();
  const doc = existing.find(({ id }) => id === savedDoc.id) ?? savedDoc;

  return <DocMenu doc={doc} pageItems={pageItems} onFind={onFind} />;
}
