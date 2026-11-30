import { describe, expect, test } from 'vitest';

import type { Preset } from './preset';
import { applyPresetChange } from './preset-change';

function presetNamed(id: string, name = id): Preset {
  return { id, name, mix: true, favourWeak: true, sources: [] };
}

const presets = [presetNamed('daily'), presetNamed('interview')];

function namesAfter(change: Parameters<typeof applyPresetChange>[1]) {
  return applyPresetChange(presets, change).map(({ name }) => name);
}

describe('applyPresetChange', () => {
  test('a new preset goes last, a saved one keeps its place', () => {
    expect(
      namesAfter({ type: 'save', preset: presetNamed('spanish') }),
    ).toEqual(['daily', 'interview', 'spanish']);
    expect(
      namesAfter({ type: 'save', preset: presetNamed('daily', 'Morning') }),
    ).toEqual(['Morning', 'interview']);
  });

  test('renames, moves and deletes a preset', () => {
    expect(
      namesAfter({ type: 'rename', id: 'daily', name: 'Morning' }),
    ).toEqual(['Morning', 'interview']);
    expect(
      namesAfter({ type: 'move', id: 'daily', after: 'interview' }),
    ).toEqual(['interview', 'daily']);
    expect(namesAfter({ type: 'delete', id: 'daily' })).toEqual(['interview']);
  });
});
