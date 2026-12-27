import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor, within } from 'storybook/test';

import { ConnectAssistant } from './connect-assistant';

const CHATGPT = {
  clientId: 'https://chatgpt.com/oauth/client.json',
  clientName: 'ChatGPT',
  returnsTo: 'chatgpt.com',
  access: 'read_write',
} as const;

const meta = {
  title: 'Account/ConnectAssistant',
  component: ConnectAssistant,
  args: {
    request: CHATGPT,
    email: 'ada@example.com',
    onAnswer: fn(() => Promise.resolve()),
  },
} satisfies Meta<typeof ConnectAssistant>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllowsReadingAndAdding: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(abilities(canvas, 'ChatGPT can')).toEqual([
      'Read your docs and cards',
      'Add to your docs or make new ones',
    ]);
    await expect(abilities(canvas, "ChatGPT can't")).toEqual([
      'Delete or rewrite anything',
    ]);
    await expect(
      canvas.getByText("You'll go back to chatgpt.com"),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));

    await expect(args.onAnswer).toHaveBeenCalledWith('read_write');
  },
};

export const AllowsReadingOnly: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Only let it read' }),
    );

    await expect(args.onAnswer).not.toHaveBeenCalled();
    await expect(abilities(canvas, 'ChatGPT can')).toEqual([
      'Read your docs and cards',
    ]);
    await expect(abilities(canvas, "ChatGPT can't")).toEqual([
      'Add to your docs or make new ones',
      'Delete or rewrite anything',
    ]);
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'ChatGPT can only read',
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Allow read only' }),
    );

    await expect(args.onAnswer).toHaveBeenCalledWith('read');
  },
};

export const ReadingOnlyCanBeTakenBack: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Only let it read' }),
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Let it add too' }),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));

    await expect(args.onAnswer).toHaveBeenCalledWith('read_write');
  },
};

export const OffersNoMoreThanWasAskedFor: Story = {
  args: { request: { ...CHATGPT, access: 'read' } },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.queryByRole('button', { name: 'Let it add too' }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));

    await expect(args.onAnswer).toHaveBeenCalledWith('read');
  },
};

export const WarnsAboutAnAppOnThisComputer: Story = {
  args: {
    request: {
      clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
      clientName: 'Claude Code',
      returnsTo: 'localhost:3118',
      access: 'read_write',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/on this computer/)).toHaveTextContent(
      "You'll go back to localhost:3118 on this computer.",
    );
  },
};

export const AnUnknownAppGetsNoLogoWhateverItCallsItself: Story = {
  args: {
    request: {
      ...CHATGPT,
      clientId: 'https://notepal.example/client.json',
      returnsTo: 'notepal.example',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('C')).toBeVisible();
  },
};

export const LocksWhileConnecting: Story = {
  args: { onAnswer: fn(() => new Promise<void>(() => undefined)) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }));

    await expect(
      await canvas.findByRole('button', { name: 'Connecting…' }),
    ).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await expect(
      canvas.getByRole('button', { name: 'Only let it read' }),
    ).toBeDisabled();
  },
};

export const CancelGivesNothingAndDoesNotSayConnecting: Story = {
  args: { onAnswer: fn(() => new Promise<void>(() => undefined)) },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));

    await expect(args.onAnswer).toHaveBeenCalledWith(null);
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Allow' })).toBeDisabled(),
    );
  },
};

type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

function abilities(canvas: Canvas, title: string) {
  return within(canvas.getByRole('list', { name: title }))
    .getAllByRole('listitem')
    .map((item) => item.textContent);
}
