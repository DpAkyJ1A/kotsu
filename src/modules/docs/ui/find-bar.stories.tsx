import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { createRef } from 'react';
import { expect, fn } from 'storybook/test';

import { FindBar } from './find-bar';

const meta = {
  title: 'Docs/FindBar',
  component: FindBar,
  args: {
    query: 'stem',
    found: { count: 3, current: 1, match: { from: 10, to: 14 } },
    fieldRef: createRef<HTMLInputElement>(),
    onFind: fn(),
    onStep: fn(),
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <div className="max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FindBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Found: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText('2/3')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('Match 2 of 3');

    await userEvent.click(canvas.getByRole('textbox', { name: 'Find in doc' }));
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await userEvent.click(canvas.getByRole('button', { name: 'Next match' }));

    await expect(args.onStep).toHaveBeenNthCalledWith(1, 1);
    await expect(args.onStep).toHaveBeenNthCalledWith(2, -1);
    await expect(args.onStep).toHaveBeenNthCalledWith(3, 1);
    await expect(canvas.getByRole('textbox')).toHaveFocus();

    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Previous match' }),
    ).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const NothingFound: Story = {
  args: { query: 'zzyzx', found: { count: 0, current: -1, match: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('0/0')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('No matches');
    await expect(
      canvas.getByRole('button', { name: 'Previous match' }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole('button', { name: 'Next match' }),
    ).toBeDisabled();
  },
};

export const Empty: Story = {
  args: { query: '', found: { count: 0, current: -1, match: null } },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('');

    await userEvent.type(canvas.getByRole('textbox'), 's');

    await expect(args.onFind).toHaveBeenCalledWith('s');
  },
};
