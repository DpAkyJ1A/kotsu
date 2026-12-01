'use client';

import { useTranslations } from 'next-intl';

import { CommandPaletteStepItem, usePaletteQuery } from '@/ui/command-palette';
import { FilePlusIcon } from '@/ui/icons';

import { useShelves } from '../hooks/use-shelves';
import { NewDocStep } from './new-doc-step';

export function NewDocCommands() {
  const t = useTranslations('shelves.docs');
  const { shelves } = useShelves();
  const query = usePaletteQuery();
  if (!query.trim()) return null;

  return shelves.map((shelf) => {
    const text = t('newDocIn', { name: shelf.name });
    return (
      <CommandPaletteStepItem
        key={shelf.id}
        id={`new-doc-in-${shelf.id}`}
        text={text}
        step={<NewDocStep shelf={shelf} />}
      >
        <FilePlusIcon />
        <span className="truncate">{text}</span>
      </CommandPaletteStepItem>
    );
  });
}
