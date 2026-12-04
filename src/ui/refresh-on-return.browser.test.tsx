import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import {
  MIN_GAP_BETWEEN_REFRESHES_MS,
  RefreshOnReturn,
} from './refresh-on-return';

const refresh = vi.fn();

const SOON = 1_000;

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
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

function comeBackToTheWindow() {
  window.dispatchEvent(new Event('blur'));
  window.dispatchEvent(new Event('focus'));
}

function switchTabsAndBack() {
  setVisibility('hidden');
  window.dispatchEvent(new Event('blur'));
  setVisibility('visible');
  window.dispatchEvent(new Event('focus'));
}

test('asks the server for the page when the tab comes back into view', async () => {
  await render(<RefreshOnReturn />);

  comeBackToTheTab();

  expect(refresh).toHaveBeenCalledOnce();
});

test('asks when the window takes the focus back, since a window beside another one never hides', async () => {
  await render(<RefreshOnReturn />);

  comeBackToTheWindow();

  expect(refresh).toHaveBeenCalledOnce();
});

test('a tab that hides asks nothing', async () => {
  await render(<RefreshOnReturn />);

  setVisibility('hidden');

  expect(refresh).not.toHaveBeenCalled();
});

test('focus that never left the window, like a click inside the page, asks nothing', async () => {
  await render(<RefreshOnReturn />);

  window.dispatchEvent(new Event('focus'));

  expect(refresh).not.toHaveBeenCalled();
});

test('a return that both shows the tab and focuses the window asks once, with no refresh after it', async () => {
  await render(<RefreshOnReturn />);

  switchTabsAndBack();
  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS * 2);

  expect(refresh).toHaveBeenCalledOnce();
});

test('a window focused while its tab still reads hidden waits for the tab to show, then asks once', async () => {
  await render(<RefreshOnReturn />);
  setVisibility('hidden');
  window.dispatchEvent(new Event('blur'));

  window.dispatchEvent(new Event('focus'));
  expect(refresh).not.toHaveBeenCalled();

  setVisibility('visible');
  expect(refresh).toHaveBeenCalledOnce();
});

test('a refresh waiting for the gap is dropped while you are in another app, and the return asks instead', async () => {
  await render(<RefreshOnReturn />);
  comeBackToTheWindow();
  comeBackToTheWindow();

  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS);
  expect(refresh).toHaveBeenCalledOnce();

  window.dispatchEvent(new Event('focus'));
  expect(refresh).toHaveBeenCalledTimes(2);
});

test('a return soon after the last refresh is not lost: it asks once the gap is over', async () => {
  await render(<RefreshOnReturn />);
  comeBackToTheWindow();

  vi.advanceTimersByTime(SOON);
  comeBackToTheWindow();
  expect(refresh).toHaveBeenCalledOnce();

  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS - SOON);
  expect(refresh).toHaveBeenCalledTimes(2);
});

test('several returns inside the gap ask once at its end', async () => {
  await render(<RefreshOnReturn />);
  comeBackToTheWindow();

  comeBackToTheWindow();
  comeBackToTheTab();
  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS);

  expect(refresh).toHaveBeenCalledTimes(2);
});

test('a tab hidden again before the gap is over asks on its next return instead', async () => {
  await render(<RefreshOnReturn />);
  comeBackToTheTab();
  comeBackToTheTab();

  setVisibility('hidden');
  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS);
  expect(refresh).toHaveBeenCalledOnce();

  setVisibility('visible');
  expect(refresh).toHaveBeenCalledTimes(2);
});

test('stops listening once it is gone, and drops a refresh it was waiting to make', async () => {
  const { unmount } = await render(<RefreshOnReturn />);
  comeBackToTheWindow();
  comeBackToTheWindow();

  await unmount();
  vi.advanceTimersByTime(MIN_GAP_BETWEEN_REFRESHES_MS);
  comeBackToTheWindow();

  expect(refresh).toHaveBeenCalledOnce();
});
