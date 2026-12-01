'use client';

import { useTranslations } from 'next-intl';
import type { KeyboardEvent, MouseEvent, RefObject } from 'react';

import { IconButton } from '@/ui/icon-button';
import { ChevronDownIcon, ChevronUpIcon, SearchIcon, XIcon } from '@/ui/icons';
import { Input } from '@/ui/input';

import type { Found } from '../core/find-in-doc';

type FindBarProps = {
  query: string;
  found: Found;
  fieldRef: RefObject<HTMLInputElement | null>;
  onFind: (query: string) => void;
  onStep: (by: 1 | -1) => void;
  onClose: () => void;
};

export function FindBar({
  query,
  found,
  fieldRef,
  onFind,
  onStep,
  onClose,
}: FindBarProps) {
  const t = useTranslations('docs.find');
  const isFinding = query.trim() !== '';
  const position = { current: found.current + 1, count: found.count };

  function stepOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onStep(event.shiftKey ? -1 : 1);
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onClose();
  }

  return (
    <div
      role="search"
      aria-label={t('label')}
      data-slot="find-bar"
      className="flex items-center gap-1"
    >
      <div className="relative min-w-0 flex-1">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={fieldRef}
          value={query}
          aria-label={t('label')}
          placeholder={t('label')}
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          className="pr-16 pl-8"
          onChange={(event) => {
            onFind(event.target.value);
          }}
          onKeyDown={(event) => {
            stepOnEnter(event);
            closeOnEscape(event);
          }}
        />
        {isFinding && (
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground tabular-nums"
          >
            {t('position', position)}
          </span>
        )}
        <span role="status" className="sr-only">
          {isFinding &&
            (found.count > 0 ? t('positionSaid', position) : t('nothing'))}
        </span>
      </div>
      <IconButton
        size="sm"
        label={t('previous')}
        disabled={found.count === 0}
        onMouseDown={keepTheFocusInTheField}
        onKeyDown={closeOnEscape}
        onClick={() => {
          onStep(-1);
        }}
      >
        <ChevronUpIcon />
      </IconButton>
      <IconButton
        size="sm"
        label={t('next')}
        disabled={found.count === 0}
        onMouseDown={keepTheFocusInTheField}
        onKeyDown={closeOnEscape}
        onClick={() => {
          onStep(1);
        }}
      >
        <ChevronDownIcon />
      </IconButton>
      <IconButton
        size="sm"
        label={t('close')}
        onKeyDown={closeOnEscape}
        onClick={onClose}
      >
        <XIcon />
      </IconButton>
    </div>
  );
}

function keepTheFocusInTheField(event: MouseEvent) {
  event.preventDefault();
}
