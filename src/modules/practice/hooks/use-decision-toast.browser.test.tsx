import '@/ui/theme.css';

import type { ReactNode } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { renderHook } from 'vitest-browser-react';

import { IntlTestProvider } from '@/i18n/testing';
import { toast, Toaster } from '@/ui/toast';

import type { Decision } from '../core/deck';
import { useDecisionToast } from './use-decision-toast';

const CLOSING_TOAST_GONE_MS = 500;

afterEach(() => {
  toast.dismiss();
});

function decision(result: Decision['result'], front: string): Decision {
  return { position: 0, front, result, previousStatus: 'new' };
}

function WithToaster({ children }: { children: ReactNode }) {
  return (
    <IntlTestProvider>
      <Toaster />
      {children}
    </IntlTestProvider>
  );
}

async function decisionToast() {
  const { result } = await renderHook(() => useDecisionToast(), {
    wrapper: WithToaster,
  });
  return result.current;
}

function notifications() {
  return page.getByRole('region', { name: /Notifications/ });
}

function afterTheOldToastLeaves() {
  return new Promise((resolve) => setTimeout(resolve, CLOSING_TOAST_GONE_MS));
}

test('a decision made right after Undo keeps its own toast, Undo included', async () => {
  const decisions = await decisionToast();
  decisions.show(decision('review', 'la cocina'), decisions.hide);
  await notifications().getByRole('button', { name: 'Undo' }).click();

  decisions.show(decision('got_it', 'la cocina'), decisions.hide);
  await afterTheOldToastLeaves();

  await expect
    .element(notifications().getByText('Got it · la cocina'))
    .toBeVisible();
  await expect
    .element(notifications().getByRole('button', { name: 'Undo' }))
    .toBeVisible();
});

test('a new decision replaces the toast, and its Undo undoes that decision', async () => {
  const decisions = await decisionToast();
  const undoTheFirst = vi.fn();
  const undoTheSecond = vi.fn();
  decisions.show(decision('review', 'la cocina'), undoTheFirst);
  decisions.show(decision('skip', 'el horno'), undoTheSecond);

  await expect
    .element(notifications().getByText('Skipped · el horno'))
    .toBeVisible();
  await expect
    .element(notifications().getByText('Review · la cocina'))
    .not.toBeInTheDocument();
  await notifications().getByRole('button', { name: 'Undo' }).click();
  expect(undoTheSecond).toHaveBeenCalledOnce();
  expect(undoTheFirst).not.toHaveBeenCalled();
});

test('hiding with no decision shown leaves the other toasts alone', async () => {
  const decisions = await decisionToast();
  toast('Saved');
  await expect.element(notifications().getByText('Saved')).toBeVisible();

  decisions.hide();
  await afterTheOldToastLeaves();

  await expect.element(notifications().getByText('Saved')).toBeVisible();
});
