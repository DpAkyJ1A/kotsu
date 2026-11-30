'use server';

import { defineAction } from '@/server/actions';

import {
  deletePreset,
  movePreset,
  renamePreset,
  savePreset,
} from './domain/presets';
import { startSession } from './domain/start-session';

export const startSessionAction = defineAction(startSession);
export const savePresetAction = defineAction(savePreset);
export const renamePresetAction = defineAction(renamePreset);
export const movePresetAction = defineAction(movePreset);
export const deletePresetAction = defineAction(deletePreset);
