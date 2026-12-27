import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Button } from './button';
import { CenteredScreen } from './centered-screen';

const meta = {
  title: 'Layout/CenteredScreen',
  component: CenteredScreen,
  args: {
    corner: (
      <Button variant="ghost" size="sm">
        English
      </Button>
    ),
    children: (
      <>
        <h1 className="text-3xl font-bold">Sign in to Kotsu</h1>
        <Button>Send code</Button>
      </>
    ),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof CenteredScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const corner = canvas.getByRole('button', { name: 'English' });
    const heading = canvas.getByRole('heading');

    await expect(canvas.getByRole('banner')).toContainElement(corner);
    await expect(canvas.getByRole('main')).toContainElement(heading);
  },
};

export const ContentThatJustFitsDoesNotScroll: Story = {
  args: {
    children: <div className="h-[calc(100dvh-5.5rem)] rounded-xl border" />,
  },
  play: async ({ canvas }) => {
    const screen = canvas.getByRole('main').parentElement;

    await expect(screen?.getBoundingClientRect().height).toBe(innerHeight);
  },
};

export const TallContentOnAPhone: Story = {
  globals: { viewport: { value: 'mobile2' } },
  args: {
    className: 'max-w-3xl',
    children: (
      <>
        <h1 className="text-3xl font-bold">Pick a starting point</h1>
        <div className="h-[150vh] rounded-xl border" />
      </>
    ),
  },
  play: async ({ canvas }) => {
    const corner = canvas.getByRole('button', { name: 'English' });
    const heading = canvas.getByRole('heading');

    await expect(corner.getBoundingClientRect().bottom).toBeLessThan(
      heading.getBoundingClientRect().top,
    );
  },
};
