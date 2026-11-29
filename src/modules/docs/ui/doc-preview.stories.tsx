import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ShelfScreen, ShelvesProvider } from '@/modules/shelves';

import {
  BOLD,
  card,
  CODE,
  codeBlock,
  colour,
  heading,
  ITALIC,
  listOf,
  paragraph,
  text,
} from '../core/markdown/testing';
import { DocPreview } from './doc-preview';

const SPANISH = {
  id: '019a9c3e-0001-7000-8000-000000000001',
  name: 'Spanish',
  color: 'violet',
} as const;

function doc(id: string, title: string) {
  return { id, shelfId: SPANISH.id, kind: 'doc', title } as const;
}

const KITCHEN = doc('019a9c3e-0101-7000-8000-000000000101', 'Kitchen & food');
const VERBS = doc('019a9c3e-0102-7000-8000-000000000102', 'Verbs');
const GREETINGS = doc('019a9c3e-0103-7000-8000-000000000103', 'Greetings');
const EMPTY = doc('019a9c3e-0104-7000-8000-000000000104', 'Empty doc');
const READING = doc(
  '019a9c3e-0105-7000-8000-000000000105',
  'Reading: El principito, chapter one, with the words I looked up',
);

const FIRST_BLOCKS = {
  [KITCHEN.id]: [
    heading(1, 'In the kitchen'),
    paragraph(
      text('la cocina', colour('violet', null), BOLD),
      ' — the kitchen. ',
      text('Gender matters', colour(null, 'yellow')),
      ': el plato, la mesa.',
    ),
    card([text('¿Cómo se dice «fork»?')], paragraph('el tenedor')),
    card([text('¿Cómo se dice «spoon»?')], paragraph('la cuchara')),
    card([text('la nevera')], paragraph('the fridge')),
  ],
  [VERBS.id]: [
    heading(2, 'Present tense'),
    paragraph('Regular verbs end in ', text('-ar', CODE), ', -er or -ir.'),
    listOf(
      'bulletList',
      [paragraph('yo hablo')],
      [paragraph('tú hablas')],
      [paragraph('él habla')],
    ),
    listOf(
      'taskList',
      [paragraph('Conjugate ten verbs')],
      [paragraph('Read one page aloud')],
    ),
    codeBlock('hablar → hablo'),
  ],
  [GREETINGS.id]: [
    card([text('¡Hola!')], paragraph('Hello!')),
    card([text('¿Qué tal?')], paragraph('How are you?')),
    card([text('Buenos días')], paragraph('Good morning')),
    card([text('Hasta luego')], paragraph('See you later')),
  ],
  [READING.id]: [
    paragraph(
      text('Lorsque j’avais six ans', ITALIC),
      ' — cuando yo tenía seis años vi una vez una magnífica lámina en un libro sobre la selva virgen que se titulaba «Historias vividas». ',
      'Representaba una serpiente boa que se tragaba a una fiera. '.repeat(12),
    ),
  ],
};

const CARD_COUNTS = {
  [KITCHEN.id]: { cards: 24, toReview: 8 },
  [GREETINGS.id]: { cards: 4, toReview: 0 },
};

const meta = {
  title: 'Docs/DocPreview',
  parameters: { nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <ShelvesProvider
      shelves={[SPANISH]}
      items={[KITCHEN, VERBS, GREETINGS, EMPTY, READING]}
    >
      <ShelfScreen
        shelfId={SPANISH.id}
        cardCounts={CARD_COUNTS}
        previews={Object.fromEntries(
          Object.entries(FIRST_BLOCKS).map(([id, blocks]) => [
            id,
            <DocPreview key={id} blocks={blocks} />,
          ]),
        )}
      />
    </ShelvesProvider>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAShelf: Story = {};

export const OnAPhone: Story = {
  globals: { viewport: { value: 'mobile2' } },
};

export const KeepsThePreviewOutOfTheTileName: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('In the kitchen')).toBeInTheDocument();
    await expect(canvas.getByText('Present tense')).toBeInTheDocument();
    await expect(
      canvas.getByRole('link', {
        name: 'Kitchen & food 24 cards · 8 to review',
      }),
    ).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Verbs' })).toBeVisible();
  },
};

export const ShowsACardAsItsQuestionAndNoControlInsideATile: Story = {
  play: async ({ canvasElement, canvas }) => {
    await expect(canvas.getByText('¿Cómo se dice «fork»?')).toBeInTheDocument();
    await expect(canvas.queryByText('el tenedor')).not.toBeInTheDocument();
    await expect(canvasElement.querySelector('ul input')).toBeNull();
    await expect(canvas.getByText('Conjugate ten verbs')).toBeInTheDocument();
  },
};
