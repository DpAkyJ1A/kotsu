import { useState } from 'react';

import type { PracticeOptions } from '../core/options';
import type { Preset } from '../core/preset';
import { matchesPreset, type Selection } from '../core/selection';
import type { ShelfSet } from '../core/setup';

type LoadedPresetInput = {
  presets: readonly Preset[];
  shelves: readonly ShelfSet[];
  selection: Selection;
  options: PracticeOptions;
};

export function useLoadedPreset({
  presets,
  shelves,
  selection,
  options,
}: LoadedPresetInput) {
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const loaded = presets.find(({ id }) => id === loadedId);
  const isUnchanged =
    loaded !== undefined &&
    matchesPreset(loaded, { selection, options }, shelves);

  return {
    active: isUnchanged ? loaded : undefined,
    changed: isUnchanged ? undefined : loaded,
    remember: setLoadedId,
  };
}
