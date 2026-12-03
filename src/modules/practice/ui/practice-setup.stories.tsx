import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';

import { SidebarProvider } from '@/ui/sidebar';
import { TooltipProvider } from '@/ui/tooltip';

import type { Setup } from '../core/setup';
import { PracticeSetup } from './practice-setup';

const SPANISH_ID = '019a9c3e-0001-7000-8000-000000000001';
const MUSIC_ID = '019a9c3e-0002-7000-8000-000000000002';

const SETUP: Setup = {
  shelves: [
    {
      id: SPANISH_ID,
      name: 'Spanish',
      color: 'teal',
      counts: { cards: 36, review: 6, new: 5 },
      docs: [
        {
          id: '019a9c3e-0011-7000-8000-000000000011',
          title: 'Kitchen',
          counts: { cards: 24, review: 6, new: 5 },
        },
        {
          id: '019a9c3e-0012-7000-8000-000000000012',
          title: 'Verbs, present tense',
          counts: { cards: 12, review: 0, new: 0 },
        },
      ],
    },
    {
      id: MUSIC_ID,
      name: 'Music theory',
      color: 'amber',
      counts: { cards: 9, review: 2, new: 1 },
      docs: [
        {
          id: '019a9c3e-0021-7000-8000-000000000021',
          title: 'Intervals',
          counts: { cards: 9, review: 2, new: 1 },
        },
      ],
    },
  ],
  presets: [
    {
      id: '019a9c3e-0031-7000-8000-000000000031',
      name: 'Daily mix',
      mix: true,
      favourWeak: true,
      sources: [{ shelfId: SPANISH_ID, count: 10 }],
    },
    {
      id: '019a9c3e-0032-7000-8000-000000000032',
      name: 'Ear training',
      mix: false,
      favourWeak: true,
      sources: [{ shelfId: MUSIC_ID, count: 5 }],
    },
  ],
};

const meta = {
  title: 'Practice/PracticeSetup',
  component: PracticeSetup,
  args: { setup: SETUP, startKeys: '⌘↵' },
  parameters: {
    layout: 'fullscreen',
    nextjs: { appDirectory: true, navigation: { pathname: '/practice' } },
  },
  decorators: [
    (Story) => (
      <SidebarProvider defaultState="closed">
        <TooltipProvider>
          <Story />
        </TooltipProvider>
      </SidebarProvider>
    ),
  ],
} satisfies Meta<typeof PracticeSetup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Wide: Story = {
  decorators: [
    (Story) => (
      <div className="flex min-h-screen w-7xl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const mix = canvas.getByRole('switch', { name: 'Mix sets' });

    await userEvent.click(canvas.getByRole('button', { name: 'Add Kitchen' }));
    await expect(mix).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(mix);
    await expect(mix).toBeChecked();

    await userEvent.click(
      canvas.getByRole('button', { name: 'Add Intervals' }),
    );
    await expect(mix).not.toHaveAttribute('aria-disabled');
    const picked = canvas.getByRole('list', { name: 'Picked sets' });
    await expect(within(picked).getAllByRole('listitem')).toHaveLength(2);
    await expect(
      within(canvas.getByRole('region', { name: 'Session' })).getByText(
        '19 cards',
        { exact: true },
      ),
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove Kitchen' }),
    );
    await expect(
      canvas.getByRole('button', { name: 'Remove Intervals' }),
    ).toHaveFocus();
    await expect(
      canvas.getByRole('button', { name: 'Add Kitchen' }),
    ).toBeVisible();
    await expect(mix).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove Intervals' }),
    );
    await expect(
      canvas.getByRole('heading', { name: 'Session' }),
    ).toHaveFocus();
  },
};

export const DocOnTopOfItsShelf: Story = {
  decorators: [
    (Story) => (
      <div className="flex min-h-screen w-7xl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Add Spanish' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Add Kitchen' }));
    const picked = canvas.getByRole('list', { name: 'Picked sets' });
    const rows = within(picked).getAllByRole('listitem');
    await expect(rows[0]).toHaveTextContent('Spanish');
    await expect(rows[1]).toHaveTextContent('Kitchen · on top of the shelf');

    const kitchen = canvas.getByRole('spinbutton', {
      name: 'Cards from Kitchen',
    });
    await userEvent.click(kitchen);
    await userEvent.keyboard('300{Enter}');
    await expect(kitchen).toHaveValue('24');
    await expect(
      canvas.getByRole('button', { name: 'All cards from Kitchen' }),
    ).toHaveAttribute('aria-disabled', 'true');

    await userEvent.keyboard('{ArrowDown}');
    await expect(kitchen).toHaveValue('23');
    await userEvent.keyboard('5{Escape}');
    await expect(kitchen).toHaveValue('23');
  },
};

const LONG_TITLE = 'Основы грамматики A1–A2 и неправильные глаголы';

export const LongNameInRussian: Story = {
  globals: { locale: 'ru' },
  args: {
    setup: {
      ...SETUP,
      shelves: SETUP.shelves.map((shelf) => ({
        ...shelf,
        docs: shelf.docs.map((doc) =>
          doc.title === 'Kitchen' ? { ...doc, title: LONG_TITLE } : doc,
        ),
      })),
    },
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-screen w-7xl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: `Добавить ${LONG_TITLE}` }),
    );
    const panel = canvas.getByRole('region', { name: 'Сессия' });
    const remove = within(panel).getByRole('button', {
      name: `Убрать ${LONG_TITLE}`,
    });
    await expect(remove.getBoundingClientRect().right).toBeLessThanOrEqual(
      panel.getBoundingClientRect().right,
    );
  },
};

export const NarrowInRussian: Story = {
  globals: { locale: 'ru' },
  decorators: [
    (Story) => (
      <div className="flex min-h-screen w-3xl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const start = canvas.getByRole('button', { name: /^Начать/ });
    const weak = canvas.getByRole('switch', { name: 'Слабые чаще' });

    await userEvent.click(
      canvas.getByRole('button', { name: 'Добавить Kitchen' }),
    );
    await expect(
      canvas.queryByRole('list', { name: 'Выбранные наборы' }),
    ).not.toBeInTheDocument();
    const startBox = start.getBoundingClientRect();
    const weakBox = weak.getBoundingClientRect();
    await expect(
      Math.abs(
        startBox.top + startBox.height / 2 - (weakBox.top + weakBox.height / 2),
      ),
    ).toBeLessThan(2);
  },
};
