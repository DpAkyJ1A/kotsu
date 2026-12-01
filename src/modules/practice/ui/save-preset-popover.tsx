'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type SubmitEvent, useId, useState } from 'react';

import { Button } from '@/ui/button';
import { PlusIcon } from '@/ui/icons';
import { Input } from '@/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/ui/popover';

import { PRESET_NAME_MAX_LENGTH } from '../core/preset';

type SavePresetPopoverProps = {
  disabled: boolean;
  className?: string;
  onSave: (name: string) => void;
};

export function SavePresetPopover({
  disabled,
  className,
  onSave,
}: SavePresetPopoverProps) {
  const t = useTranslations('practice.savePreset');
  const titleId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');

  function handleOpenChange(open: boolean) {
    setIsOpen(open);
    if (open) setName('');
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsOpen(false);
    onSave(name.trim());
  }

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          className={cn('font-medium text-muted-foreground', className)}
        >
          <PlusIcon />
          {t('open')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-labelledby={titleId}>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <h2 id={titleId} className="text-sm font-semibold">
            {t('title')}
          </h2>
          <Input
            aria-label={t('name')}
            placeholder={t('placeholder')}
            value={name}
            maxLength={PRESET_NAME_MAX_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
          <Button type="submit" size="sm" disabled={name.trim() === ''}>
            {t('save')}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
