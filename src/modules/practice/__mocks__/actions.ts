import { fn } from 'storybook/test';

import type * as actions from '../actions';

export const startSessionAction = fn<typeof actions.startSessionAction>(
  ({ id = '' }) => Promise.resolve({ ok: true, data: { id } }),
);

export const answerCardAction = fn<typeof actions.answerCardAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);

export const undoAnswerAction = fn<typeof actions.undoAnswerAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);

export const finishSessionAction = fn<typeof actions.finishSessionAction>(() =>
  Promise.resolve({ ok: true, data: { presetId: null } }),
);

export const repeatSessionAction = fn<typeof actions.repeatSessionAction>(
  ({ id = '' }) => Promise.resolve({ ok: true, data: { id } }),
);

export const savePresetAction = fn<typeof actions.savePresetAction>(
  ({ id = '' }) => Promise.resolve({ ok: true, data: { id } }),
);

export const renamePresetAction = fn<typeof actions.renamePresetAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);

export const movePresetAction = fn<typeof actions.movePresetAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);

export const deletePresetAction = fn<typeof actions.deletePresetAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);
