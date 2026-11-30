'use server';

import { defineAction } from '@/server/actions';

import { answerCard, finishSession, undoAnswer } from './domain/commands';
import {
  deletePreset,
  movePreset,
  renamePreset,
  savePreset,
} from './domain/presets';
import { repeatSession } from './domain/repeat-session';
import { startSession } from './domain/start-session';

export const startSessionAction = defineAction(startSession);
export const answerCardAction = defineAction(answerCard);
export const undoAnswerAction = defineAction(undoAnswer);
export const finishSessionAction = defineAction(finishSession);
export const repeatSessionAction = defineAction(repeatSession);
export const savePresetAction = defineAction(savePreset);
export const renamePresetAction = defineAction(renamePreset);
export const movePresetAction = defineAction(movePreset);
export const deletePresetAction = defineAction(deletePreset);
