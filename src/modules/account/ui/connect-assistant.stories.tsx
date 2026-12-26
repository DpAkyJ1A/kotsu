import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor } from 'storybook/test';

import { ConnectAssistant } from './connect-assistant';

const meta = {
  title: 'Account/ConnectAssistant',
  component: ConnectAssistant,
  args: {
    request: {
      clientName: 'Claude',
      returnsTo: 'claude.ai',
      access: 'read_write',
    },
    onAnswer: fn(() => Promise.resolve()),
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ConnectAssistant>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConnectsToReadAndWrite: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole('radio', { name: 'Read & write' }),
    ).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));

    await expect(args.onAnswer).toHaveBeenCalledWith('read_write');
  },
};

export const ConnectsToReadOnly: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Read only' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));

    await expect(args.onAnswer).toHaveBeenCalledWith('read');
  },
};

export const CancelGivesNothing: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));

    await expect(args.onAnswer).toHaveBeenCalledWith(null);
  },
};

export const OffersNoMoreThanWasAskedFor: Story = {
  args: {
    request: { clientName: 'Claude', returnsTo: 'claude.ai', access: 'read' },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('radio')).toHaveLength(1);
  },
};

export const WarnsAboutAnAppOnThisComputer: Story = {
  args: {
    request: {
      clientName: 'Claude Code',
      returnsTo: 'localhost:3118',
      access: 'read_write',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/an app on this computer/)).toBeVisible();
  },
};

export const LocksWhileAnswering: Story = {
  args: { onAnswer: fn(() => new Promise<void>(() => undefined)) },
  play: async ({ canvas, userEvent }) => {
    const connect = canvas.getByRole('button', { name: 'Connect' });

    await userEvent.click(connect);

    await waitFor(() => expect(connect).toBeDisabled());
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  },
};
