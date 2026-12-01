import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';

import { Command, CommandList } from '@/ui/command';

import type { SearchResults } from '../core/search';
import { FoundResults } from './found-results';

const RESULTS: SearchResults = {
  shelves: [
    {
      id: '7f1c2a10-0000-4000-8000-000000000001',
      name: 'Spanish',
      color: 'violet',
    },
    {
      id: '7f1c2a10-0000-4000-8000-000000000002',
      name: 'Spanish songs',
      color: 'teal',
    },
  ],
  items: [
    {
      id: '7f1c2a10-0000-4000-8000-000000000003',
      kind: 'doc',
      title: 'Irregular verbs',
      shelfName: 'Spanish',
      snippet: [
        { text: 'Tener and venir change their stem in the ', hit: false },
        { text: 'past', hit: true },
        { text: ' tense.', hit: false },
      ],
    },
    {
      id: '7f1c2a10-0000-4000-8000-000000000004',
      kind: 'doc',
      title: 'Past tense in songs',
      shelfName: 'Spanish songs',
      snippet: null,
    },
  ],
  cards: [
    {
      id: '7f1c2a10-0000-4000-8000-000000000005',
      itemId: '7f1c2a10-0000-4000-8000-000000000003',
      blockId: '7f1c2a10-0000-4000-8000-000000000006',
      front: 'How do you say «I had» in the past?',
      docTitle: 'Irregular verbs',
    },
  ],
};

const AN_EMPTY_CMDK_LISTBOX = {
  a11y: {
    config: { rules: [{ id: 'aria-required-children', enabled: false }] },
  },
};

const meta = {
  title: 'Search/FoundResults',
  component: FoundResults,
  args: {
    found: { status: 'ready', results: RESULTS },
    query: 'past',
    onOpen: fn(),
  },
  decorators: [
    (Story) => (
      <Command
        label="Search"
        shouldFilter={false}
        className="max-w-xl rounded-2xl border bg-popover"
      >
        <CommandList label="Search results">
          <Story />
        </CommandList>
      </Command>
    ),
  ],
} satisfies Meta<typeof FoundResults>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Found: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const doc = canvas.getByRole('option', { name: /^Irregular verbs/ });
    await expect(doc.querySelector('mark')).toHaveTextContent('past');

    await userEvent.click(canvas.getByRole('option', { name: /I had/ }));

    await expect(args.onOpen).toHaveBeenCalledWith(
      '/docs/7f1c2a10-0000-4000-8000-000000000003#7f1c2a10-0000-4000-8000-000000000006',
    );
  },
};

export const DocsOpenAtTheirWords: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('option', { name: /^Irregular verbs/ }),
    );
    await userEvent.click(
      canvas.getByRole('option', { name: /^Past tense in songs/ }),
    );

    await expect(args.onOpen).toHaveBeenNthCalledWith(
      1,
      '/docs/7f1c2a10-0000-4000-8000-000000000003?q=past',
    );
    await expect(args.onOpen).toHaveBeenNthCalledWith(
      2,
      '/docs/7f1c2a10-0000-4000-8000-000000000004',
    );
  },
};

export const OnlyShelves: Story = {
  args: {
    found: {
      status: 'ready',
      results: { shelves: RESULTS.shelves, items: [], cards: [] },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('option')).toHaveLength(2);
    await expect(canvas.queryByText('Docs')).not.toBeVisible();
  },
};

export const Searching: Story = {
  parameters: AN_EMPTY_CMDK_LISTBOX,
  args: { found: { status: 'searching', results: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Searching…')).toBeVisible();
  },
};

export const NothingFound: Story = {
  parameters: AN_EMPTY_CMDK_LISTBOX,
  args: {
    found: { status: 'ready', results: { shelves: [], items: [], cards: [] } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nothing found')).toBeVisible();
  },
};

export const Failed: Story = {
  parameters: AN_EMPTY_CMDK_LISTBOX,
  args: { found: { status: 'failed' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Couldn.t search/)).toBeVisible();
  },
};
