import { z } from 'zod';

import { Source } from './source';

export const PRESET_NAME_MAX_LENGTH = 60;
export const MOST_SETS_PER_PRESET = 50;

const PresetId = z.uuid();
const PresetName = z.string().trim().min(1).max(PRESET_NAME_MAX_LENGTH);

export const SavePresetInput = z.strictObject({
  id: z.uuidv7().optional(),
  name: PresetName,
  sources: z.array(Source).min(1).max(MOST_SETS_PER_PRESET),
  mix: z.boolean(),
  favourWeak: z.boolean(),
});

export const RenamePresetInput = z.strictObject({
  id: PresetId,
  name: PresetName,
});

export const MovePresetInput = z
  .strictObject({ id: PresetId, after: PresetId.optional() })
  .refine(({ id, after }) => id !== after);

export const DeletePresetInput = z.strictObject({ id: PresetId });

export type Preset = {
  id: string;
  name: string;
  mix: boolean;
  favourWeak: boolean;
  sources: Source[];
};

export type PresetRow = Omit<Preset, 'sources'> & {
  source: {
    itemId: string | null;
    shelfId: string | null;
    count: number;
  } | null;
};

export type Move = 'earlier' | 'later';

export const MOVES: readonly Move[] = ['earlier', 'later'];

export function presetsFrom(rows: readonly PresetRow[]): Preset[] {
  const presets = new Map<string, Preset>();
  for (const { source, ...preset } of rows) {
    const found = presets.get(preset.id) ?? { ...preset, sources: [] };
    const set = sourceOf(source);
    if (set) found.sources.push(set);
    presets.set(preset.id, found);
  }
  return [...presets.values()];
}

export function afterOnMove(
  presets: readonly Preset[],
  { id, move }: { id: string; move: Move },
) {
  const index = presets.findIndex((preset) => preset.id === id);
  const target = move === 'earlier' ? index - 1 : index + 1;
  if (index === -1 || target < 0 || target >= presets.length) return null;
  const after = move === 'earlier' ? presets[target - 1] : presets[target];
  return { after: after?.id };
}

function sourceOf(source: PresetRow['source']): Source | null {
  if (source === null) return null;
  const { itemId, shelfId, count } = source;
  if (itemId !== null) return { itemId, count };
  if (shelfId !== null) return { shelfId, count };
  return null;
}
