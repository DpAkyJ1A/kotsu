import type { Item } from './item';
import type { Shelf } from './shelf';

export function shelfTree({
  shelves,
  items,
}: {
  shelves: Shelf[];
  items: Item[];
}) {
  return {
    shelves: shelves.map(({ id, name }) => ({
      id,
      name,
      items: items
        .filter(({ shelfId }) => shelfId === id)
        .map(({ id: itemId, kind, title }) => ({ id: itemId, kind, title })),
    })),
  };
}
