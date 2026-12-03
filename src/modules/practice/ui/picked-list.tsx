'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { ShelfDot } from '@/modules/shelves';
import { IconButton } from '@/ui/icon-button';
import { XIcon } from '@/ui/icons';
import { PALETTE_EDGE } from '@/ui/palette-edge';

import type { PickedSet, SetRef } from '../core/selection';

const ROWS_SHOWN = 6;

type PickedListProps = {
  sets: readonly PickedSet[];
  onRemove: (set: SetRef) => void;
  onEmptied: () => void;
};

export function PickedList({ sets, onRemove, onEmptied }: PickedListProps) {
  const t = useTranslations('practice');
  const list = useRef<HTMLUListElement>(null);

  function removeAndFocusNeighbour(index: number, set: SetRef) {
    const buttons = list.current?.querySelectorAll('button');
    const neighbour = buttons?.[index + 1] ?? buttons?.[index - 1];
    onRemove(set);
    if (neighbour) neighbour.focus();
    else onEmptied();
  }

  if (sets.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        {t('nothingPicked')}
      </p>
    );
  }

  const hidden = sets.length - ROWS_SHOWN;

  return (
    <div className="grid grid-cols-1 gap-1">
      <ul
        ref={list}
        aria-label={t('picked')}
        className={cn(
          'grid grid-cols-1 gap-0.5',
          hidden > 0 && 'max-h-52 overflow-y-auto mask-b-from-80% pb-3',
        )}
      >
        {sets.map(({ set, name, color, count, isOnTop }, index) => (
          <li
            key={'itemId' in set ? set.itemId : set.shelfId}
            className={cn(
              'relative flex items-center gap-2 rounded-lg py-0.5 text-sm',
              isOnTop ? 'pl-7' : 'pl-2',
            )}
          >
            {isOnTop ? (
              <span
                aria-hidden
                className={cn(
                  'absolute -top-0.5 bottom-1/2 left-3 w-2 rounded-bl-md border-b-2 border-l-2 opacity-50',
                  PALETTE_EDGE[color],
                )}
              />
            ) : (
              <ShelfDot color={color} />
            )}
            <span className="min-w-0 flex-1 truncate font-semibold">
              {name}
              {isOnTop && <span className="sr-only">{` · ${t('onTop')}`}</span>}
            </span>
            <span className="font-bold text-muted-foreground tabular-nums">
              {count}
            </span>
            <IconButton
              size="sm"
              label={t('removeSet', { name })}
              className="size-7 text-muted-foreground"
              onClick={() => {
                removeAndFocusNeighbour(index, set);
              }}
            >
              <XIcon />
            </IconButton>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          {t('morePicked', { count: hidden })}
        </p>
      )}
    </div>
  );
}
