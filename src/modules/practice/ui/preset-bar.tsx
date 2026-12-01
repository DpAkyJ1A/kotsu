'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { Button } from '@/ui/button';
import { RotateCwIcon } from '@/ui/icons';

import type { Preset } from '../core/preset';
import { usePresetActions } from '../hooks/use-preset-actions';
import type { PresetList } from '../hooks/use-preset-list';
import { PresetChip } from './preset-chip';
import { SavePresetPopover } from './save-preset-popover';

type PresetBarProps = {
  list: PresetList;
  draft: Omit<Preset, 'id' | 'name'>;
  active: Preset | undefined;
  changed: Preset | undefined;
  className?: string;
  onLoad: (preset: Preset) => void;
  onSaved: (id: string) => void;
};

export function PresetBar({
  list,
  draft,
  active,
  changed,
  className,
  onLoad,
  onSaved,
}: PresetBarProps) {
  const t = useTranslations('practice');
  const chips = useRef<HTMLUListElement>(null);
  const actions = usePresetActions({
    list,
    draft,
    listRef: chips,
    onSaved,
  });

  return (
    <ul
      ref={chips}
      aria-label={t('presets')}
      tabIndex={-1}
      className={cn('mb-5 flex flex-wrap gap-2 outline-none', className)}
    >
      {list.presets.map((preset) => (
        <PresetChip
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
            className="rounded-full border"
            onClick={() => {
              actions.update(changed);
            }}
          >
            <RotateCwIcon />
            {t('updatePreset', { name: changed.name })}
          </Button>
        </li>
      )}
      <li>
        <SavePresetPopover
          disabled={!actions.hasSets}
          className="rounded-full border border-dashed"
          onSave={actions.saveNew}
        />
      </li>
    </ul>
  );
}
