import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import {
  MIN_GAP_BETWEEN_REFRESHES_MS,
  RefreshOnReturn,
} from './refresh-on-return';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  refresh.mockClear();
  Reflect.deleteProperty(document, 'visibilityState');
});

function setVisibility(visibility: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    value: visibility,
    configurable: true,
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

function comeBackToTheTab() {
  setVisibility('hidden');
  setVisibility('visible');
}

function focusTheWindow() {
  window.dispatchEvent(new Event('focus'));
}

test('asks the server for the page when the tab comes back into view', async () => {
  await render(<RefreshOnReturn />);

  comeBackToTheTab();

  expect(refresh).toHaveBeenCalledOnce();
});

test('asks when the window takes the focus back, since a window beside another one never hides', async () => {
  await render(<RefreshOnReturn />);

  focusTheWindow();

  expect(refresh).toHaveBeenCalledOnce();
});

test('a tab that hides asks nothing', async () => {
  await render(<RefreshOnReturn />);

  setVisibility('hidden');

  expect(refresh).not.toHaveBeenCalled();
});

test('a return that both shows the tab and focuses the window asks once', async () => {
  await render(<RefreshOnReturn />);

  comeBackToTheTab();
  focusTheWindow();

  expect(refresh).toHaveBeenCalledOnce();
});

test('asks again only once the gap between refreshes has passed', async () => {
  await render(<RefreshOnReturn />);
  focusTheWindow();

  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS - 1);
  focusTheWindow();
  expect(refresh).toHaveBeenCalledOnce();

  vi.advanceTimersByTime(1);
  focusTheWindow();
  expect(refresh).toHaveBeenCalledTimes(2);
});

test('stops listening once it is gone', async () => {
  const { unmount } = await render(<RefreshOnReturn />);

  await unmount();
  focusTheWindow();

  expect(refresh).not.toHaveBeenCalled();
});
