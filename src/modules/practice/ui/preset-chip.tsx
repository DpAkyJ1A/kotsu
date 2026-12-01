'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { type Ending, NameInput } from '@/modules/shelves';

import { type Move, type Preset, PRESET_NAME_MAX_LENGTH } from '../core/preset';
import { PresetMenu } from './preset-menu';

type PresetChipProps = {
  preset: Preset;
  isActive: boolean;
  moves: readonly Move[];
  onLoad: () => void;
  onRename: (name: string) => void;
  onMove: (move: Move) => void;
  onDelete: () => void;
};

export function PresetChip({
  preset,
  isActive,
  moves,
  onLoad,
  onRename,
  onMove,
  onDelete,
}: PresetChipProps) {
  const t = useTranslations('practice');
  const [isRenaming, setIsRenaming] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  function startRenaming() {
    flushSync(() => {
      setIsRenaming(true);
    });
  }

  function stopRenaming({ restoreFocus }: Ending) {
    flushSync(() => {
      setIsRenaming(false);
    });
    if (restoreFocus) button.current?.focus();
  }

  if (isRenaming) {
    return (
      <li>
        <NameInput
          label={t('presetName')}
          maxLength={PRESET_NAME_MAX_LENGTH}
          defaultValue={preset.name}
          className="w-44 rounded-full px-3"
          onSave={(name, ending) => {
            stopRenaming(ending);
            if (name !== preset.name) onRename(name);
          }}
          onCancel={stopRenaming}
        />
      </li>
    );
  }

  return (
    <li
      className={cn(
        'group/preset flex h-8 items-center rounded-full text-sm font-semibold transition-colors',
        isActive
          ? 'bg-violet text-violet-foreground'
          : 'bg-muted text-secondary-foreground',
      )}
    >
      <button
        ref={button}
        type="button"
        aria-pressed={isActive}
        className="h-full rounded-full pr-1 pl-3 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        onClick={onLoad}
      >
        {preset.name}
        {preset.sources.length === 0 && (
          <span className="ml-1 font-medium opacity-70">
            {t('presetEmpty')}
          </span>
        )}
      </button>
      <PresetMenu
        name={preset.name}
        moves={moves}
        orientation="horizontal"
        className="mr-0.5 size-7 rounded-full text-current opacity-60 group-hover/preset:opacity-100 group-has-focus-visible/preset:opacity-100 group-has-data-[state=open]/preset:opacity-100"
        onRename={startRenaming}
        onMove={onMove}
        onDelete={onDelete}
      />
    </li>
  );
}
