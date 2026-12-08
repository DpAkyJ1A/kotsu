'use client';

import type { Item } from '../core/item';
import { useItems } from './use-items';

export function useDocTitle(doc: Item) {
  const { existing } = useItems();
  return existing.find(({ id }) => id === doc.id)?.title ?? doc.title;
}
