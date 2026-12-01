import type { RefObject } from 'react';
import { v7 as uuidv7 } from 'uuid';

import { afterOnMove, type Move, MOVES, type Preset } from '../core/preset';
import type { PresetList } from './use-preset-list';

type PresetActionsOptions = {
  list: PresetList;
  draft: Omit<Preset, 'id' | 'name'>;
  listRef: RefObject<HTMLUListElement | null>;
  onSaved: (id: string) => void;
};

export function usePresetActions({
  list,
  draft,
  listRef,
  onSaved,
}: PresetActionsOptions) {
  function movesOf(id: string) {
    return MOVES.filter(
      (move) => afterOnMove(list.presets, { id, move }) !== null,
    );
  }

  function move(id: string, to: Move) {
    const place = afterOnMove(list.presets, { id, move: to });
    if (place) list.move(id, place.after);
  }

  function saveNew(name: string) {
    const id = uuidv7();
    list.save({ ...draft, id, name });
    onSaved(id);
  }

  function update(preset: Preset) {
    list.save({ ...preset, ...draft });
  }

  function deleteAndFocusNeighbour(id: string) {
    const index = list.presets.findIndex((preset) => preset.id === id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(
      'button[aria-pressed]',
    );
    const neighbour = buttons?.[index + 1] ?? buttons?.[index - 1];
    list.delete(id);
    if (neighbour) neighbour.focus();
    else listRef.current?.focus();
  }

  return {
    hasSets: draft.sources.length > 0,
    movesOf,
    move,
    saveNew,
    update,
    deleteAndFocusNeighbour,
  };
}
