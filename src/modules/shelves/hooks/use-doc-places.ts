'use client';

import type { Item } from '../core/item';
import { itemsOn } from '../core/item-change';
import type { Shelf } from '../core/shelf';
import { useItems } from './use-items';
import { useShelves } from './use-shelves';

type DocPlace = { doc: Item; shelf: Shelf };

export function useDocPlaces(): DocPlace[] {
  const { items } = useItems();
  const { shelves } = useShelves();
  return shelves.flatMap((shelf) =>
    itemsOn(items, shelf.id)
      .filter(({ kind }) => kind === 'doc')
      .map((doc) => ({ doc, shelf })),
  );
}
