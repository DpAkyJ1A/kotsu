import { fn } from 'storybook/test';

import type * as actions from '../actions';

export const pickVisitorLocaleAction = fn<
  typeof actions.pickVisitorLocaleAction
>(() => Promise.resolve());

export const updateSettingsAction = fn<typeof actions.updateSettingsAction>(
  () =>
    Promise.resolve({
      ok: true,
      data: {
        theme: 'system',
        locale: 'en',
        dayEndsAt: '04:00',
        weekStart: 'monday',
        timeFormat: 'h24',
      },
    }),
);

export const changeAppAccessAction = fn<typeof actions.changeAppAccessAction>(
  () => Promise.resolve({ ok: true, data: undefined }),
);

export const disconnectAppAction = fn<typeof actions.disconnectAppAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);

export const createTokenAction = fn<typeof actions.createTokenAction>(() =>
  Promise.resolve({ ok: false, error: { code: 'INTERNAL' } }),
);

export const revokeTokenAction = fn<typeof actions.revokeTokenAction>(() =>
  Promise.resolve({ ok: true, data: undefined }),
);

export const renameTokenAction = fn<typeof actions.renameTokenAction>(() =>
  Promise.resolve({ ok: false, error: { code: 'INTERNAL' } }),
);

export const regenerateTokenAction = fn<typeof actions.regenerateTokenAction>(
  () => Promise.resolve({ ok: false, error: { code: 'INTERNAL' } }),
);
