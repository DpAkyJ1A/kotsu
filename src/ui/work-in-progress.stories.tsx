import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { WorkInProgress } from './work-in-progress';

const meta = {
  title: 'Components/WorkInProgress',
  component: WorkInProgress,
  args: {
    title: 'Calendar is still being built',
    description:
      'The bee is on it. Your schedule will live here: daily habits and done ticks.',
    plans: [
      'Day, week, month and year',
      'Repeating habits and events',
      'A daily minimum and a streak',
      'Your year as a heatmap',
    ],
  },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="flex min-h-dvh flex-col">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WorkInProgress>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Calendar is still being built' }),
    ).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4);
    await expect(canvasElement.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  },
};

export const OnAPhone: Story = {
  globals: { viewport: { value: 'mobile2' } },
  play: async ({ canvasElement }) => {
    const meadow = canvasElement.querySelector('svg');

    await expect(meadow?.getBoundingClientRect().right).toBeLessThanOrEqual(
      window.innerWidth,
    );
  },
};
