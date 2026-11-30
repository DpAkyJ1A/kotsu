import { movedAfter } from '@/lib/order-key';
import type { PaletteColor } from '@/lib/palette-colors';

import type { Shelf } from './shelf';

export type ShelfPatch = { name?: string; color?: PaletteColor };

export type ShelfChange =
  | { type: 'create'; shelf: Shelf }
  | { type: 'update'; id: string; patch: ShelfPatch }
  | { type: 'move'; id: string; after: string | undefined }
  | { type: 'delete'; id: string };

export function applyShelfChange(
  shelves: readonly Shelf[],
  change: ShelfChange,
): Shelf[] {
  switch (change.type) {
    case 'create':
      return [...shelves, change.shelf];
    case 'update':
      return shelves.map((shelf) =>
        shelf.id === change.id ? { ...shelf, ...change.patch } : shelf,
      );
    case 'move':
      return movedAfter(shelves, change);
    case 'delete':
      return shelves.filter((shelf) => shelf.id !== change.id);
  }
}
