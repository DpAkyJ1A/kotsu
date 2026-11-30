'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { v7 as uuidv7 } from 'uuid';

import { Button } from '@/ui/button';
import { RotateCwIcon } from '@/ui/icons';

import { afterOnMove, type Move, type Preset } from '../core/preset';
import type { PresetList } from '../hooks/use-preset-list';
import { PresetChip } from './preset-chip';
import { SavePresetPopover } from './save-preset-popover';

const MOVES: readonly Move[] = ['left', 'right'];

type PresetBarProps = {
  list: PresetList;
  draft: Omit<Preset, 'id' | 'name'>;
  active: Preset | undefined;
  changed: Preset | undefined;
  onLoad: (preset: Preset) => void;
  onSaved: (id: string) => void;
};

export function PresetBar({
  list,
  draft,
  active,
  changed,
  onLoad,
  onSaved,
}: PresetBarProps) {
  const t = useTranslations('practice');
  const hasSets = draft.sources.length > 0;
  const chips = useRef<HTMLUListElement>(null);

  function saveNew(name: string) {
    const id = uuidv7();
    list.save({ ...draft, id, name });
    onSaved(id);
  }

  function deleteAndFocusNeighbour(id: string) {
    const index = list.presets.findIndex((preset) => preset.id === id);
    const buttons = chips.current?.querySelectorAll<HTMLButtonElement>(
      'button[aria-pressed]',
    );
    const neighbour = buttons?.[index + 1] ?? buttons?.[index - 1];
    list.delete(id);
    if (neighbour) neighbour.focus();
    else chips.current?.focus();
  }

  return (
    <ul
      ref={chips}
      aria-label={t('presets')}
      tabIndex={-1}
      className="mb-5 flex flex-wrap gap-2 outline-none"
    >
      {list.presets.map((preset) => (
        <PresetChip
          key={preset.id}
          preset={preset}
          isActive={preset.id === active?.id}
          moves={MOVES.filter(
            (move) =>
              afterOnMove(list.presets, { id: preset.id, move }) !== null,
          )}
          onLoad={() => {
            onLoad(preset);
          }}
          onRename={(name) => {
            list.rename(preset.id, name);
          }}
          onMove={(move) => {
            const place = afterOnMove(list.presets, { id: preset.id, move });
            if (place) list.move(preset.id, place.after);
          }}
          onDelete={() => {
            deleteAndFocusNeighbour(preset.id);
          }}
        />
      ))}
      {changed && hasSets && (
        <li>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full border"
            onClick={() => {
              list.save({ ...changed, ...draft });
            }}
          >
            <RotateCwIcon />
            {t('updatePreset', { name: changed.name })}
          </Button>
        </li>
      )}
      <li>
        <SavePresetPopover disabled={!hasSets} onSave={saveNew} />
      </li>
    </ul>
  );
}
