import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';
import type { JSONContent, TiptapEditorHTMLElement } from '@tiptap/core';
import {
  expect,
  mocked,
  type MockInstance,
  screen,
  spyOn,
  waitFor,
  within,
} from 'storybook/test';

import { ShelvesProvider } from '@/modules/shelves';
import { CommandPalette } from '@/ui/command-palette';
import { PageCommandsProvider } from '@/ui/page-commands';
import { isApplePlatform } from '@/ui/shortcut';
import { SidebarInset, SidebarProvider } from '@/ui/sidebar';
import { Toaster } from '@/ui/toast';
import { TooltipProvider } from '@/ui/tooltip';

import { saveDocAction } from '../actions';
import type { DocAnchor } from '../core/doc-anchors';
import {
  card,
  docOf,
  heading,
  link,
  paragraph,
  text,
} from '../core/markdown/testing';
import { DocEditor } from './doc-editor';

const SPANISH = {
  id: '019a9c3e-0001-7000-8000-000000000001',
  name: 'Spanish',
  color: 'violet',
} as const;

function doc(id: string, title: string) {
  return { id, shelfId: SPANISH.id, kind: 'doc', title } as const;
}

const VERBS = doc('019a9c3e-0101-7000-8000-000000000101', 'Verbs');
const IRREGULAR = doc('019a9c3e-0102-7000-8000-000000000102', 'Irregular');

const PRESENTE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
const SER = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';
const NEVERA = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f03';
const THERE_PRESENTE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f11';
const THERE_TENER = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f12';
const GONE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f19';

const IRREGULAR_ANCHORS: DocAnchor[] = [
  { blockId: THERE_PRESENTE, kind: 'heading', level: 2, text: 'Presente' },
  { blockId: THERE_TENER, kind: 'card', level: null, text: 'tener' },
];

const IS_APPLE = isApplePlatform(navigator.userAgent);
const MOD = IS_APPLE ? 'Meta' : 'Control';
const MOD_K = `{${MOD}>}k{/${MOD}}`;
const MOD_SHIFT_L = `{${MOD}>}{Shift>}l{/Shift}{/${MOD}}`;

function withId(blockId: string, node: JSONContent): JSONContent {
  return { ...node, attrs: { ...node.attrs, blockId } };
}

const ANCHORS_BODY = docOf(
  withId(PRESENTE, heading(2, 'Presente')),
  withId(
    SER,
    paragraph(
      'Ser and estar both mean to be; see ',
      text('tener', link(`/docs/${IRREGULAR.id}#${THERE_TENER}`)),
      ', ',
      text(
        'the irregular present',
        link(`/docs/${IRREGULAR.id}#${THERE_PRESENTE}~yo%20tengo`),
      ),
      ', ',
      text('a lost line', link(`/docs/${IRREGULAR.id}#${GONE}`)),
      ' and ',
      text('the top', link(`/docs/${VERBS.id}#${PRESENTE}`)),
      '.',
    ),
  ),
  withId(NEVERA, card([text('la nevera')], paragraph('the fridge'))),
);

let written: MockInstance<Clipboard['write']>;

type Story = StoryObj<typeof meta>;
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];
type UserEvent = Parameters<NonNullable<Story['play']>>[0]['userEvent'];

const meta = {
  title: 'Docs/Anchors',
  args: { content: ANCHORS_BODY },
  parameters: { nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'desktop' } },
  render: ({ content }) => (
    <DocEditor
      doc={{
        id: VERBS.id,
        content,
        version: 1,
        sizeBytes: 0,
        cardStatuses: {},
      }}
      title={VERBS.title}
      place={{ doc: VERBS, shelf: SPANISH }}
      storageHref={{ pathname: `/docs/${VERBS.id}` }}
    />
  ),
  decorators: [
    (Story) => (
      <TooltipProvider>
        <ShelvesProvider shelves={[SPANISH]} items={[VERBS, IRREGULAR]}>
          <PageCommandsProvider>
            <SidebarProvider defaultState="closed">
              <CommandPalette isApple={IS_APPLE}>{null}</CommandPalette>
              <SidebarInset>
                <Story />
              </SidebarInset>
            </SidebarProvider>
          </PageCommandsProvider>
        </ShelvesProvider>
        <Toaster />
      </TooltipProvider>
    ),
  ],
  beforeEach: () => {
    mocked(saveDocAction).mockImplementation(({ version }) =>
      Promise.resolve({ ok: true, data: { version: version + 1 } }),
    );
    const fetched = spyOn(window, 'fetch').mockImplementation((input) =>
      Promise.resolve(
        Response.json(
          answerTo(input instanceof Request ? input.url : String(input)),
        ),
      ),
    );
    written = spyOn(navigator.clipboard, 'write').mockResolvedValue();
    return () => {
      fetched.mockRestore();
      written.mockRestore();
    };
  },
} satisfies Meta<{ content: JSONContent | null }>;

export default meta;

function answerTo(path: string) {
  if (path === `/api/docs/${IRREGULAR.id}/anchors`) {
    return { ok: true, data: IRREGULAR_ANCHORS };
  }
  const blockId = path.split('/').at(-1);
  const found = IRREGULAR_ANCHORS.find((anchor) => anchor.blockId === blockId);
  return { ok: true, data: found ?? null };
}

async function docBody(canvas: Canvas) {
  const body = await canvas.findByRole('textbox', { name: 'Doc text' });
  await waitFor(() => expect(body).toHaveTextContent('both mean to be'));
  return body;
}

function editorOf(body: HTMLElement) {
  const { editor } = body as TiptapEditorHTMLElement;
  if (!editor) throw new Error('The body has no editor');
  return editor;
}

async function select(body: HTMLElement, words: string, length = words.length) {
  const editor = editorOf(body);
  let from = -1;
  editor.state.doc.descendants((node, position) => {
    const index = node.isText ? (node.text ?? '').indexOf(words) : -1;
    if (from === -1 && index !== -1) from = position + index;
  });
  editor
    .chain()
    .focus()
    .setTextSelection({ from, to: from + length })
    .run();
  await waitFor(() => expect(body).toHaveFocus());
}

function linkIn(body: HTMLElement, words: string) {
  const found = [...body.querySelectorAll('a')].find(
    (anchor) => anchor.textContent === words,
  );
  if (!found) throw new Error(`No link reads "${words}"`);
  return found;
}

function picker() {
  return screen.findByRole('dialog', { name: 'Link' });
}

function optionsIn(dialog: HTMLElement) {
  return within(dialog)
    .getAllByRole('option')
    .map((option) => option.textContent);
}

function toolbarButton(name: string) {
  return within(screen.getByRole('toolbar', { name: 'Formatting' })).getByRole(
    'button',
    { name },
  );
}

async function copiedAddress() {
  await waitFor(() => expect(written).toHaveBeenCalled());
  const [item] = written.mock.lastCall?.[0] ?? [];
  if (!item) throw new Error('Nothing was copied');
  const [plain, html] = await Promise.all([
    item.getType('text/plain').then((blob) => blob.text()),
    item.getType('text/html').then((blob) => blob.text()),
  ]);
  return { plain, html };
}

async function hover(userEvent: UserEvent, anchor: HTMLElement) {
  await userEvent.hover(anchor);
  return screen.findByRole('dialog', { name: 'Link' });
}

async function hoverAway(userEvent: UserEvent, anchor: HTMLElement) {
  await userEvent.unhover(anchor);
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: 'Link' })).toBeNull(),
  );
}

function clickOn(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const at = {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX: left + width / 2,
    clientY: top + height / 2,
  };
  for (const type of ['mousedown', 'mouseup', 'click']) {
    element.dispatchEvent(new MouseEvent(type, at));
  }
}

export const ArrowRightOnADocListsItsHeadingsAndCardsToLinkTo: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'Ser and estar');

    await userEvent.keyboard(MOD_K);
    const dialog = await picker();
    await userEvent.keyboard('irreg{ArrowRight}');
    await waitFor(() =>
      expect(optionsIn(dialog)).toEqual(['Whole doc', 'Presente', 'tener']),
    );
    await expect(within(dialog).getByRole('combobox')).toHaveAttribute(
      'placeholder',
      'Search headings and cards',
    );
    await userEvent.keyboard('pres{Enter}');

    await expect(linkIn(body, 'Ser and estar')).toHaveAttribute(
      'href',
      `/docs/${IRREGULAR.id}#${THERE_PRESENTE}`,
    );
  },
};

export const BackspaceInAnEmptyFieldGoesBackToTheDocs: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'Ser and estar');

    await userEvent.keyboard(MOD_K);
    const dialog = await picker();
    await userEvent.keyboard('irreg{Tab}');
    await waitFor(() => expect(optionsIn(dialog)).toContain('Presente'));
    await userEvent.keyboard('{Backspace}');

    await expect(optionsIn(dialog)).toEqual([
      'VerbsThis doc',
      'IrregularSpanish',
    ]);
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('dialog', { name: 'Link' })).toBeNull();
  },
};

export const WithNothingSelectedAHeadingOfThisDocGoesInAsItsText: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'both mean', 0);

    await userEvent.click(toolbarButton('Link'));
    const dialog = await picker();
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(optionsIn(dialog)).toEqual(['Presente', 'la nevera']),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await expect(linkIn(body, 'la nevera')).toHaveAttribute(
      'href',
      `/docs/${VERBS.id}#${NEVERA}`,
    );
  },
};

export const TheShortcutCopiesALinkToTheSelectedPhrase: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'both mean');

    await userEvent.keyboard(MOD_SHIFT_L);

    const { plain, html } = await copiedAddress();
    await expect(plain).toBe(
      `${window.location.origin}/docs/${VERBS.id}#${SER}~both%20mean`,
    );
    await expect(html).toBe(`<a href="${plain}">both mean</a>`);
    await expect(await screen.findByText('Link copied')).toBeInTheDocument();
  },
};

export const TheToolbarCopiesALinkToTheBlockOfTheCaret: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'nevera', 0);

    await userEvent.click(toolbarButton('Copy link to block'));

    const { plain, html } = await copiedAddress();
    await expect(plain).toBe(
      `${window.location.origin}/docs/${VERBS.id}#${NEVERA}`,
    );
    await expect(html).toBe(`<a href="${plain}">la nevera</a>`);
  },
};

export const ThePaletteCopiesALinkToTheBlockOfTheCaret: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'Presente', 0);

    await userEvent.keyboard(MOD_K);
    const palette = await screen.findByRole('dialog', {
      name: 'Search and commands',
    });
    await userEvent.click(
      within(palette).getByRole('option', { name: 'Copy link to block' }),
    );

    await expect((await copiedAddress()).plain).toBe(
      `${window.location.origin}/docs/${VERBS.id}#${PRESENTE}`,
    );
  },
};

export const HoveringAHeadingShowsAButtonThatCopiesItsLink: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    await userEvent.hover(
      within(body).getByRole('heading', { name: 'Presente' }),
    );
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Copy link to heading' }),
    );

    await expect((await copiedAddress()).plain).toBe(
      `${window.location.origin}/docs/${VERBS.id}#${PRESENTE}`,
    );
    await expect(body).not.toHaveFocus();
  },
};

export const HoveringACardShowsTheSameButtonThatCopiesItsLink: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    await userEvent.hover(within(body).getByText('the fridge'));
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Copy link to card' }),
    );

    await expect((await copiedAddress()).plain).toBe(
      `${window.location.origin}/docs/${VERBS.id}#${NEVERA}`,
    );
    await expect(body).not.toHaveFocus();
  },
};

export const HoveringALinkToAPlaceShowsWhatIsThere: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    const toACard = await hover(userEvent, linkIn(body, 'tener'));
    await waitFor(() =>
      expect(toACard).toHaveTextContent('IrregularSpanish› tener'),
    );
    await hoverAway(userEvent, linkIn(body, 'tener'));

    const toAPhrase = await hover(
      userEvent,
      linkIn(body, 'the irregular present'),
    );
    await waitFor(() => expect(toAPhrase).toHaveTextContent('“yo tengo”'));
    await hoverAway(userEvent, linkIn(body, 'the irregular present'));

    const toAGonePlace = await hover(userEvent, linkIn(body, 'a lost line'));
    await waitFor(() =>
      expect(toAGonePlace).toHaveTextContent(
        'This place is no longer in the doc',
      ),
    );
    await hoverAway(userEvent, linkIn(body, 'a lost line'));

    const toThisDoc = await hover(userEvent, linkIn(body, 'the top'));
    await expect(toThisDoc).toHaveTextContent('VerbsSpanish› Presente');
  },
};

export const ALinkToAPlaceInThisDocScrollsThereAndMarksIt: Story = {
  play: async ({ canvas }) => {
    const body = await docBody(canvas);
    const pushed = spyOn(window.history, 'pushState');

    clickOn(linkIn(body, 'the top'));

    await expect(pushed).toHaveBeenCalledWith(
      null,
      '',
      `/docs/${VERBS.id}#${PRESENTE}`,
    );
    await expect(getRouter().push).not.toHaveBeenCalled();
    await expect(body.querySelector('.animate-anchor-flash')).toHaveTextContent(
      'Presente',
    );
    pushed.mockRestore();
    window.history.replaceState(
      null,
      '',
      window.location.pathname + window.location.search,
    );
  },
};

export const OpeningAtAPlaceThatIsGoneSaysSo: Story = {
  beforeEach: () => {
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', `${pathname}${search}#${GONE}`);
    return () => {
      window.history.replaceState(null, '', `${pathname}${search}`);
    };
  },
  play: async ({ canvas }) => {
    await docBody(canvas);

    await expect(
      await screen.findByText('This place is no longer in the doc'),
    ).toBeInTheDocument();
  },
};
