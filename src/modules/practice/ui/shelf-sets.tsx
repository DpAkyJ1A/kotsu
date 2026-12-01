'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { ShelfDot } from '@/modules/shelves';
import { FileTextIcon } from '@/ui/icons';
import { PALETTE_EDGE } from '@/ui/palette-edge';

import type { ShelfSet } from '../core/setup';
import type { useSelection } from '../hooks/use-selection';
import { SetRow } from './set-row';

type ShelfSetsProps = {
  shelf: ShelfSet;
  selection: ReturnType<typeof useSelection>;
};

export function ShelfSets({ shelf, selection }: ShelfSetsProps) {
  const t = useTranslations('practice');
  const shelfSet = { shelfId: shelf.id };
  const isShelfChosen = selection.countOf(shelfSet) !== undefined;

  return (
    <div
      role="group"
      aria-label={t('sets', { name: shelf.name })}
      className="mb-4"
    >
      <ul className="grid grid-cols-1 gap-1">
        <SetRow
          name={shelf.name}
          icon={<ShelfDot color={shelf.color} className="size-3" />}
          counts={shelf.counts}
          count={selection.countOf(shelfSet)}
          onAdd={() => {
            selection.add(shelfSet, shelf.counts.cards);
          }}
          onCount={(count) => {
            selection.changeCount(shelfSet, count);
          }}
        />
        {shelf.docs.length > 0 && (
          <li className="relative">
            {isShelfChosen && (
              <span
                aria-hidden
                className={cn(
                  'absolute -top-1 bottom-0 left-1.5 border-l-2 opacity-50',
                  PALETTE_EDGE[shelf.color],
                )}
              />
            )}
            <ul className="grid grid-cols-1 gap-1 pl-4">
              {shelf.docs.map((doc) => {
                const docSet = { itemId: doc.id };
                return (
                  <SetRow
                    key={doc.id}
                    name={doc.title}
                    icon={<FileTextIcon />}
                    counts={doc.counts}
                    count={selection.countOf(docSet)}
                    onTopOf={isShelfChosen ? shelf.name : undefined}
                    onAdd={() => {
                      selection.add(docSet, doc.counts.cards);
                    }}
                    onCount={(count) => {
                      selection.changeCount(docSet, count);
                    }}
                  />
                );
              })}
            </ul>
          </li>
        )}
      </ul>
    </div>
  );
}
