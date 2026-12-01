'use client';

import { useTranslations } from 'next-intl';
import { type SubmitEvent, useId, useState, useTransition } from 'react';

import { CommandStepField } from '@/ui/command';
import { useFinishStep } from '@/ui/command-palette';

import { ITEM_TITLE_MAX_LENGTH } from '../core/item';
import type { Shelf } from '../core/shelf';
import { useItems } from '../hooks/use-items';
import { ShelfDot } from './shelf-dot';

export function NewDocStep({ shelf }: { shelf: Shelf }) {
  const t = useTranslations('shelves.docs');
  const items = useItems();
  const finishStep = useFinishStep();
  const [title, setTitle] = useState('');
  const [isCreating, startCreating] = useTransition();
  const hintId = useId();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    startCreating(async () => {
      if (await items.createDoc(shelf.id, title.trim())) finishStep();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={t('newDocIn', { name: shelf.name })}
    >
      <CommandStepField
        before={
          <span className="flex max-w-40 shrink-0 items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-sm">
            <ShelfDot color={shelf.color} />
            <span className="truncate">{shelf.name}</span>
          </span>
        }
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
        }}
        aria-label={t('title')}
        aria-describedby={hintId}
        placeholder={t('title')}
        required
        pattern=".*\S.*"
        maxLength={ITEM_TITLE_MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="go"
        readOnly={isCreating}
      />
      <p id={hintId} className="px-4 py-3 text-xs text-muted-foreground">
        {t('newDocStepHint')}
      </p>
    </form>
  );
}
