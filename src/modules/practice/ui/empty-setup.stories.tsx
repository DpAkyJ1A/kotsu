import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { ShelvesProvider } from '@/modules/shelves';

import { EmptySetup } from './empty-setup';

const SPANISH = {
  id: '019a9c3e-0001-7000-8000-000000000001',
  name: 'Spanish',
  color: 'teal',
} as const;

const KITCHEN = {
  id: '019a9c3e-0011-7000-8000-000000000011',
  shelfId: SPANISH.id,
  kind: 'doc',
  title: 'Kitchen',
} as const;

const meta = {
  title: 'Practice/EmptySetup',
  component: EmptySetup,
  parameters: {
    layout: 'fullscreen',
    nextjs: { appDirectory: true, navigation: { pathname: '/practice' } },
  },
} satisfies Meta<typeof EmptySetup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithDocs: Story = {
  decorators: [
    (Story) => (
      <ShelvesProvider shelves={[SPANISH]} items={[KITCHEN]}>
        <div className="flex min-h-dvh flex-col">
          <Story />
        </div>
      </ShelvesProvider>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'No cards to practise yet' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Go to Shelves' }),
    ).toHaveAttribute('href', '/shelves');
  },
};

export const TapWakesTheBeeForOneHop: Story = {
  ...WithDocs,
  play: async ({ canvas }) => {
    const bee = canvas.getByRole('button', { name: 'Wake the bee' });
    await expect(bee.querySelectorAll('[data-slot=snore]')).toHaveLength(3);

    await userEvent.click(bee);
    await expect(bee.querySelectorAll('[data-slot=snore]')).toHaveLength(0);
    await waitFor(
      () => expect(bee.querySelectorAll('[data-slot=snore]')).toHaveLength(3),
      {
        timeout: 5_000,
      },
    );
  },
};

export const ShelfWithoutDocs: Story = {
  decorators: [
    (Story) => (
      <ShelvesProvider shelves={[SPANISH]} items={[]}>
        <div className="flex min-h-dvh flex-col">
          <Story />
        </div>
      </ShelvesProvider>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New doc' }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole(
      'dialog',
      { name: 'New doc' },
    );
    await expect(
      within(dialog).getByRole('textbox', { name: 'Doc title' }),
    ).toHaveFocus();
  },
};

export const OnAPhoneInRussian: Story = {
  ...WithDocs,
  globals: { locale: 'ru', viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'К полкам' });

    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      window.innerWidth,
    );
    await expect(link.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      window.innerHeight,
    );
  },
};
