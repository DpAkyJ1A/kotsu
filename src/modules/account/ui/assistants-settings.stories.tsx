import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, mocked, screen, spyOn, waitFor, within } from 'storybook/test';

import { toast, Toaster } from '@/ui/toast';

import {
  createTokenAction,
  regenerateTokenAction,
  renameTokenAction,
  revokeTokenAction,
} from '../actions';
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
    localStorage.removeItem('kotsu.account.assistant');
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
    await expect(rows[0]).toHaveTextContent('CursorAb3dEf…Never usedRead only');
    await expect(rows[1]).toHaveTextContent(
      'Claude Code · MacBook7Hq2bX…Last used 2 hours agoRead & write',
    );
    await expect(
      canvas.getByRole('figure', { name: 'Server URL' }),
    ).toHaveTextContent(`${window.location.origin}/api/mcp`);
  },
};

export const AVeryLongName: Story = {
  beforeEach: () => {
    answers = [
      listing([
        {
          ...CLAUDE_CODE,
          name: 'Claude Code · the work MacBook Pro in the office on the 3rd',
        },
        CURSOR,
      ]),
    ];
  },
  play: async ({ canvas }) => {
    const [row] = await canvas.findAllByRole('listitem');

    await expect(row).toHaveTextContent('7Hq2bX…');
    await expect(
      canvas.getByText(/^Claude Code · the work MacBook Pro/),
    ).toHaveAttribute(
      'title',
      'Claude Code · the work MacBook Pro in the office on the 3rd',
    );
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
      screen.getByRole('figure', { name: 'Run in a terminal' }),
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

async function pickAction(
  canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'],
  userEvent: Parameters<NonNullable<Story['play']>>[0]['userEvent'],
  token: string,
  action: string,
) {
  await userEvent.click(
    await canvas.findByRole('button', { name: `Actions for ${token}` }),
  );
  await userEvent.click(
    await screen.findByRole('menuitem', { name: new RegExp(`^${action}`) }),
  );
}

export const TheMenuSaysWhenTheTokenWasMade: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Actions for Cursor' }),
    );

    const menu = await screen.findByRole('menu', {
      name: 'Actions for Cursor',
    });
    await expect(menu).toHaveTextContent(/^Created Dec 1, 2026Rename/);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(menu).not.toBeInTheDocument());
  },
};

export const RevokesAToken: Story = {
  beforeEach: () => {
    answers = [listing([CURSOR, CLAUDE_CODE]), listing([CLAUDE_CODE])];
  },
  play: async ({ canvas, userEvent }) => {
    await pickAction(canvas, userEvent, 'Cursor', 'Revoke');
    const confirm = await screen.findByRole('dialog', {
      name: 'Revoke “Cursor”?',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Revoke' }));

    await expect(revokeTokenAction).toHaveBeenCalledWith({ id: CURSOR.id });
    await waitFor(() => expect(confirm).not.toBeInTheDocument());
    await expect(await canvas.findAllByRole('listitem')).toHaveLength(1);
  },
};

export const RenamesAToken: Story = {
  beforeEach: () => {
    answers = [
      listing([CURSOR]),
      listing([{ ...CURSOR, name: 'Cursor · iMac' }]),
    ];
    mocked(renameTokenAction).mockResolvedValue({
      ok: true,
      data: { ...CURSOR, name: 'Cursor · iMac' },
    });
  },
  play: async ({ canvas, userEvent }) => {
    await pickAction(canvas, userEvent, 'Cursor', 'Rename');
    const name = await screen.findByLabelText('Name');
    await expect(name).toHaveValue('Cursor');
    await userEvent.clear(name);
    await userEvent.type(name, 'Cursor · iMac');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await expect(renameTokenAction).toHaveBeenCalledWith({
      id: CURSOR.id,
      name: 'Cursor · iMac',
    });
    await expect(await canvas.findByText('Cursor · iMac')).toBeVisible();
    await waitFor(() =>
      expect(
        canvas.getByRole('button', { name: 'Actions for Cursor · iMac' }),
      ).toHaveFocus(),
    );
  },
};

export const RegeneratesAToken: Story = {
  beforeEach: () => {
    mocked(regenerateTokenAction).mockResolvedValue({
      ok: true,
      data: { token: CURSOR, raw: RAW },
    });
  },
  play: async ({ canvas, userEvent }) => {
    await pickAction(canvas, userEvent, 'Cursor', 'Regenerate');
    await screen.findByRole('dialog', { name: 'Regenerate “Cursor”?' });
    await userEvent.click(screen.getByRole('button', { name: 'Regenerate' }));

    await expect(regenerateTokenAction).toHaveBeenCalledWith({
      id: CURSOR.id,
    });
    await screen.findByRole('dialog', { name: 'Token regenerated' });
    await expect(
      screen.getByRole('figure', { name: 'Token' }),
    ).toHaveTextContent(RAW);
    await expect(
      screen.getByText("Copy it now. You won't see it again."),
    ).toBeVisible();
  },
};

export const ShowsCopiedOnTheButton: Story = {
  play: async ({ canvas, userEvent }) => {
    const written = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const serverUrl = await canvas.findByRole('figure', { name: 'Server URL' });
    const copy = within(serverUrl).getByRole('button', {
      name: 'Copy Server URL',
    });

    await userEvent.click(copy);

    await expect(copy).toHaveAccessibleName('Copied Server URL');
    await expect(written).toHaveBeenCalledWith(
      `${window.location.origin}/api/mcp`,
    );
    await waitFor(() => expect(copy).toHaveAccessibleName('Copy Server URL'), {
      timeout: 3000,
    });
    written.mockRestore();
  },
};

export const SwitchesTheAssistant: Story = {
  play: async ({ canvas, userEvent }) => {
    const assistants = await canvas.findByRole('radiogroup', {
      name: 'Assistant',
    });
    await expect(
      within(assistants).getByRole('radio', { name: 'Claude Code' }),
    ).toBeChecked();

    await userEvent.click(
      within(assistants).getByRole('radio', { name: 'Codex' }),
    );

    await expect(
      canvas.getByRole('figure', {
        name: 'Add to ~/.codex/config.toml',
      }),
    ).toHaveTextContent(
      'http_headers = { Authorization = "Bearer <your-token>" }',
    );
    await expect(
      canvas.queryByRole('figure', { name: 'Run in a terminal' }),
    ).not.toBeInTheDocument();
  },
};

export const KeepsTheCopyButtonWidthWhenCopied: Story = {
  play: async ({ canvas, userEvent }) => {
    const written = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const setup = await canvas.findByRole('figure', {
      name: 'Run in a terminal',
    });
    const copy = within(setup).getByRole('button', { name: /^Copy/ });
    const widthBefore = copy.getBoundingClientRect().width;

    await userEvent.click(copy);

    await expect(copy).toHaveAccessibleName(/^Copied/);
    await expect(copy.getBoundingClientRect().width).toBe(widthBefore);
    written.mockRestore();
  },
};
