import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Skeleton } from './skeleton';

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ListRow: Story = {
  render: () => (
    <div className="flex max-w-120 items-center gap-3 rounded-xl border p-3">
      <Skeleton className="size-9 rounded-lg" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-3 w-16" />
    </div>
  ),
};
