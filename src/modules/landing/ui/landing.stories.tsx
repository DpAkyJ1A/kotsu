import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';

import { Landing } from './landing';

const meta = {
  title: 'Landing/Landing',
  component: Landing,
  args: { languageMenu: null, month: 'December' },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Landing>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', {
        level: 1,
        name: 'Practise anything, every day.',
      }),
    ).toBeVisible();
    await expect(
      canvas.getByText('AI assistant: Building now'),
    ).toBeInTheDocument();
  },
};

export const TapsPlayThePieces: Story = {
  play: async ({ canvas }) => {
    const answer = canvas.getByText('ser for what it is, estar for how');

    await userEvent.click(canvas.getByText('Irregular verbs'));
    await expect(answer).not.toBeInTheDocument();

    const results = canvas
      .getAllByRole('listitem', { hidden: true })
      .filter((item) => item.textContent.includes('the past'));
    await expect(results[0]).toHaveClass('bg-muted');
    await userEvent.click(canvas.getByText('irreg pas'));
    await expect(results[0]).not.toHaveClass('bg-muted');
  },
};

export const OnAPhone: Story = {
  globals: { viewport: { value: 'mobile2' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('tap to try')).toBeVisible();
    const pieces = canvasElement.querySelectorAll('[data-slot="desk-piece"]');
    for (const piece of pieces) {
      await expect(piece.getBoundingClientRect().right).toBeLessThanOrEqual(
        window.innerWidth,
      );
    }
  },
};
