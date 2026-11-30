import { startTransition, useOptimistic } from 'react';

import { useActionMutation } from '@/ui/use-action-mutation';

import {
  deletePresetAction,
  movePresetAction,
  renamePresetAction,
  savePresetAction,
} from '../actions';
import type { Preset } from '../core/preset';
import { applyPresetChange, type PresetChange } from '../core/preset-change';

export type PresetList = ReturnType<typeof usePresetList>;

export function usePresetList(saved: Preset[]) {
  const [presets, showChange] = useOptimistic(saved, applyPresetChange);
  const savePreset = useActionMutation(savePresetAction);
  const renamePreset = useActionMutation(renamePresetAction);
  const movePreset = useActionMutation(movePresetAction);
  const deletePreset = useActionMutation(deletePresetAction);

  function change(presetChange: PresetChange, save: () => Promise<unknown>) {
    startTransition(async () => {
      showChange(presetChange);
      await save();
    });
  }

  return {
    presets,
    save: (preset: Preset) => {
      change({ type: 'save', preset }, () => savePreset(preset));
    },
    rename: (id: string, name: string) => {
      change({ type: 'rename', id, name }, () => renamePreset({ id, name }));
    },
    move: (id: string, after: string | undefined) => {
      change({ type: 'move', id, after }, () => movePreset({ id, after }));
    },
    delete: (id: string) => {
      change({ type: 'delete', id }, () => deletePreset({ id }));
    },
  };
}
