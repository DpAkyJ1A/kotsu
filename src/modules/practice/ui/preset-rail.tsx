'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';

import { Button } from '@/ui/button';
import { RotateCwIcon } from '@/ui/icons';

import type { Preset } from '../core/preset';
import { usePresetActions } from '../hooks/use-preset-actions';
import type { PresetList } from '../hooks/use-preset-list';
import { PresetRailItem } from './preset-rail-item';
import { SavePresetPopover } from './save-preset-popover';

type PresetRailProps = {
  list: PresetList;
  draft: Omit<Preset, 'id' | 'name'>;
  active: Preset | undefined;
  changed: Preset | undefined;
  className?: string;
  onLoad: (preset: Preset) => void;
  onSaved: (id: string) => void;
};

export function PresetRail({
  list,
  draft,
  active,
  changed,
  className,
  onLoad,
  onSaved,
}: PresetRailProps) {
  const t = useTranslations('practice');
  const rows = useRef<HTMLUListElement>(null);
  const actions = usePresetActions({
    list,
    draft,
    listRef: rows,
    onSaved,
  });
  const titleId = useId();

  return (
    <div className={cn('grid gap-2', className)}>
      <h2
        id={titleId}
        className="px-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
      >
        {t('presets')}
      </h2>
      <ul
        ref={rows}
        aria-labelledby={titleId}
        tabIndex={-1}
        className="grid gap-0.5 outline-none"
      >
        {list.presets.map((preset) => (
          <PresetRailItem
            key={preset.id}
            preset={preset}
            isActive={preset.id === active?.id}
            moves={actions.movesOf(preset.id)}
            onLoad={() => {
              onLoad(preset);
            }}
            onRename={(name) => {
              list.rename(preset.id, name);
            }}
            onMove={(move) => {
              actions.move(preset.id, move);
            }}
            onDelete={() => {
              actions.deleteAndFocusNeighbour(preset.id);
            }}
          />
        ))}
        {changed && actions.hasSets && (
          <li>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start rounded-lg px-3"
              onClick={() => {
                actions.update(changed);
              }}
            >
              <RotateCwIcon />
              <span className="truncate">
                {t('updatePreset', { name: changed.name })}
              </span>
            </Button>
          </li>
        )}
        <li>
          <SavePresetPopover
            disabled={!actions.hasSets}
            className="w-full justify-start rounded-lg px-3"
            onSave={actions.saveNew}
          />
        </li>
      </ul>
    </div>
  );
}
