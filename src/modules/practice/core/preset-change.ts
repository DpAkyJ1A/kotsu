import { movedAfter } from '@/lib/order-key';

import type { Preset } from './preset';

export type PresetChange =
  | { type: 'save'; preset: Preset }
  | { type: 'rename'; id: string; name: string }
  | { type: 'move'; id: string; after: string | undefined }
  | { type: 'delete'; id: string };

export function applyPresetChange(
  presets: readonly Preset[],
  change: PresetChange,
): Preset[] {
  switch (change.type) {
    case 'save':
      return presets.some(({ id }) => id === change.preset.id)
        ? presets.map((preset) =>
            preset.id === change.preset.id ? change.preset : preset,
          )
        : [...presets, change.preset];
    case 'rename':
      return presets.map((preset) =>
        preset.id === change.id ? { ...preset, name: change.name } : preset,
      );
    case 'move':
      return movedAfter(presets, change);
    case 'delete':
      return presets.filter(({ id }) => id !== change.id);
  }
}
