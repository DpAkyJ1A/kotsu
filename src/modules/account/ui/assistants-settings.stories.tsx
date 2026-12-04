import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, mocked, screen, spyOn, waitFor } from 'storybook/test';

import { toast, Toaster } from '@/ui/toast';

import { createTokenAction, revokeTokenAction } from '../actions';
import type { ApiToken } from '../core/api-token';
import { AssistantsSettings } from './assistants-settings';

const RAW = 'kotsu_7Hq2bX9kLm4Np8Rs1Tv5Wy0Za3Cd6Ef9Gh2Jk5Mn8Pq';

const CLAUDE_CODE: ApiToken = {
  id: '0193b1c2-7d4e-7000-8000-000000000001',
  name: 'Claude Code · MacBook',
  prefix: 'kotsu_7Hq2bX',
  scope: 'read_write',
  createdAt: new Date('2026-11-28T09:00:00Z'),
  lastUsedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
};

const CURSOR: ApiToken = {
  id: '0193b1c2-7d4e-7000-8000-000000000002',
  name: 'Cursor',
  prefix: 'kotsu_Ab3dEf',
  scope: 'read',
  createdAt: new Date('2026-12-01T18:30:00Z'),
  lastUsedAt: null,
};

let answers: (() => Promise<Response>)[] = [];

function listing(tokens: ApiToken[]) {
  return () => Promise.resolve(Response.json({ ok: true, data: tokens }));
}

function never() {
  return new Promise<Response>(() => undefined);
}

function serverError() {
  return Promise.resolve(
    Response.json({ ok: false, error: { code: 'INTERNAL' } }),
  );
}

async function shownToast(text: string) {
  const shown = (await screen.findByText(text)).closest('[data-sonner-toast]');
  await waitFor(() => expect(shown).toHaveStyle({ opacity: '1' }));
}

const meta = {
  title: 'Account/AssistantsSettings',
  component: AssistantsSettings,
  decorators: [
    (Story) => (
      <>
        <div className="max-w-120">
          <Story />
        </div>
        <Toaster />
      </>
    ),
  ],
  beforeEach: () => {
    answers = [listing([CURSOR, CLAUDE_CODE])];
    const fetched = spyOn(window, 'fetch').mockImplementation(
      () => (answers.length > 1 ? answers.shift() : answers[0])?.() ?? never(),
    );
    return () => {
      fetched.mockRestore();
      toast.dismiss();
    };
  },
} satisfies Meta<typeof AssistantsSettings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const rows = await canvas.findAllByRole('listitem');
    await expect(rows[0]).toHaveTextContent(
      'Cursorkotsu_Ab3dEf… · Read onlyCreated Dec 1, 2026 · Never used',
    );
    await expect(rows[1]).toHaveTextContent(
      'Claude Code · MacBookkotsu_7Hq2bX… · Read & writeCreated Nov 28, 2026 · Last used 2 hours ago',
    );
    await expect(
      canvas.getByRole('figure', { name: 'Server URL' }),
    ).toHaveTextContent(`${window.location.origin}/api/mcp`);
  },
};

export const OnAPhone: Story = {
  globals: { viewport: { value: 'mobile2' } },
};

export const InRussian: Story = {
  globals: { locale: 'ru' },
};

export const Loading: Story = {
  beforeEach: () => {
    answers = [never];
  },
};

export const Empty: Story = {
  beforeEach: () => {
    answers = [listing([])];
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        'No tokens yet. Create one for each assistant you connect.',
      ),
    ).toBeVisible();
  },
};

export const LoadsAgainAfterAFailure: Story = {
  beforeEach: () => {
    answers = [serverError, listing([CURSOR])];
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Try again' }),
    );

    await expect(await canvas.findAllByRole('listitem')).toHaveLength(1);
  },
};

export const ShowsANewTokenOnce: Story = {
  beforeEach: () => {
    answers = [listing([CURSOR]), listing([CURSOR, CLAUDE_CODE])];
    mocked(createTokenAction).mockResolvedValue({
      ok: true,
      data: { token: CLAUDE_CODE, raw: RAW },
    });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New token' }));
    await userEvent.type(
      await screen.findByLabelText('Name'),
      'Claude Code · MacBook',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Create token' }));

    const created = await screen.findByRole('dialog', {
      name: 'Token created',
    });
    await expect(createTokenAction).toHaveBeenCalledWith({
      name: 'Claude Code · MacBook',
      scope: 'read_write',
    });
    await expect(
      screen.getByRole('figure', { name: 'Token' }),
    ).toHaveTextContent(RAW);
    await expect(
      screen.getByRole('figure', { name: /^Claude Code/ }),
    ).toHaveTextContent(`Authorization: Bearer ${RAW}`);

    await userEvent.click(screen.getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(created).not.toBeInTheDocument());
    await expect(screen.queryByText(RAW)).not.toBeInTheDocument();
    await expect(await canvas.findAllByRole('listitem')).toHaveLength(2);
  },
};

export const CreatesAReadOnlyToken: Story = {
  beforeEach: () => {
    mocked(createTokenAction).mockResolvedValue({
      ok: true,
      data: { token: CURSOR, raw: RAW },
    });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New token' }));
    await userEvent.type(await screen.findByLabelText('Name'), 'Cursor');
    await userEvent.click(screen.getByRole('radio', { name: 'Read only' }));

    await expect(
      screen.getByText(
        'The assistant can search and read your shelves, docs and cards.',
      ),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Create token' }));

    await expect(createTokenAction).toHaveBeenCalledWith({
      name: 'Cursor',
      scope: 'read',
    });
  },
};

export const SaysWhenThereAreTooManyTokens: Story = {
  beforeEach: () => {
    mocked(createTokenAction).mockResolvedValue({
      ok: false,
      error: { code: 'LIMIT' },
    });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New token' }));
    await userEvent.type(await screen.findByLabelText('Name'), 'One more');
    await userEvent.click(screen.getByRole('button', { name: 'Create token' }));

    await shownToast(
      "You already have 20 tokens. Revoke one you don't use to create another.",
    );
    await expect(
      screen.getByRole('dialog', { name: 'New token' }),
    ).toBeVisible();
  },
};

export const RevokesAToken: Story = {
  beforeEach: () => {
    answers = [listing([CURSOR, CLAUDE_CODE]), listing([CLAUDE_CODE])];
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Revoke Cursor' }),
    );
    const confirm = await screen.findByRole('dialog', {
      name: 'Revoke “Cursor”?',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Revoke' }));

    await expect(revokeTokenAction).toHaveBeenCalledWith({ id: CURSOR.id });
    await waitFor(() => expect(confirm).not.toBeInTheDocument());
    await expect(await canvas.findAllByRole('listitem')).toHaveLength(1);
  },
};
