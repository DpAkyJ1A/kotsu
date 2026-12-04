import 'server-only';

import { z } from 'zod';

import { defineTool } from '@/server/mcp/define-tool';

import { FIRST_OPTIONS } from '../core/options';
import { MOST_SETS_PER_PRESET, SavePresetInput } from '../core/preset';
import { MAX_CARDS_PER_SET } from '../core/source';
import { savePreset } from './presets';

export const createPracticePresetTool = defineTool({
  name: 'create_practice_preset',
  description: `Saves a practice preset, a named set-up the user starts a card session from, at the end of their presets. sources are the sets in order, up to ${String(MOST_SETS_PER_PRESET)}: each a doc ({itemId, count}) or a whole shelf ({shelfId, count}), ids from list_shelves, with how many of its cards a session draws (1 to ${String(MAX_CARDS_PER_SET)}). mix (default true) mixes the cards of all sets instead of going set by set; favourWeak (default true) draws more cards to review and new ones, fewer learned ones. Answers JSON with the preset's id.`,
  input: SavePresetInput.omit({ id: true }).extend({
    mix: z.boolean().default(FIRST_OPTIONS.mix),
    favourWeak: z.boolean().default(FIRST_OPTIONS.favourWeak),
  }),
  readOnly: false,
  run: savePreset,
  format: (saved) => JSON.stringify(saved),
});
