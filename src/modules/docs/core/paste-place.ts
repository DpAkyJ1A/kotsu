import type { ResolvedPos } from '@tiptap/pm/model';

import { ANSWER, QUESTION } from './card-parts';
import { BODY_CELL, HEADER_CELL } from './table-parts';

export type PastePlace = 'doc' | 'answer' | 'cell' | 'question';

const PLACES: Partial<Record<string, PastePlace>> = {
  [ANSWER]: 'answer',
  [QUESTION]: 'question',
  [HEADER_CELL]: 'cell',
  [BODY_CELL]: 'cell',
};

export function pastePlaceAt($position: ResolvedPos): PastePlace | null {
  if ($position.parent.type.spec.code) return null;
  for (let depth = $position.depth; depth > 0; depth -= 1) {
    const place = PLACES[$position.node(depth).type.name];
    if (place) return place;
  }
  return 'doc';
}

export function holdsOnlyLines(place: PastePlace) {
  return place === 'cell' || place === 'question';
}
