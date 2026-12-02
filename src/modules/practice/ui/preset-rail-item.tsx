'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { type Ending, NameInput } from '@/modules/shelves';

import { type Move, type Preset, PRESET_NAME_MAX_LENGTH } from '../core/preset';
import { PresetMenu } from './preset-menu';

type PresetRailItemProps = {
  preset: Preset;
  isActive: boolean;
  moves: readonly Move[];
  onLoad: () => void;
  onRename: (name: string) => void;
  onMove: (move: Move) => void;
  onDelete: () => void;
};

export function PresetRailItem({
  preset,
  isActive,
  moves,
  onLoad,
  onRename,
  onMove,
  onDelete,
}: PresetRailItemProps) {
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
          className="w-full px-3"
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
        'group/preset flex h-9 items-center rounded-lg text-sm font-semibold transition-colors',
        isActive
          ? 'bg-violet text-violet-foreground'
          : 'text-sidebar-foreground hover:bg-accent',
      )}
    >
      <button
        ref={button}
        type="button"
        aria-pressed={isActive}
        className="h-full min-w-0 flex-1 truncate rounded-lg pl-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
        orientation="vertical"
        className="mr-1 size-7 text-current opacity-60 group-hover/preset:opacity-100 group-has-focus-visible/preset:opacity-100 group-has-data-[state=open]/preset:opacity-100"
        onRename={startRenaming}
        onMove={onMove}
        onDelete={onDelete}
      />
    </li>
  );
}
