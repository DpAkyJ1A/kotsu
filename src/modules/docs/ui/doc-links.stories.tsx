import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';
import type { JSONContent, TiptapEditorHTMLElement } from '@tiptap/core';
import { expect, mocked, screen, spyOn, waitFor, within } from 'storybook/test';

import { ShelvesProvider } from '@/modules/shelves';
import { isApplePlatform } from '@/ui/shortcut';
import { SidebarInset, SidebarProvider } from '@/ui/sidebar';
import { Toaster } from '@/ui/toast';
import { TooltipProvider } from '@/ui/tooltip';

import { saveDocAction } from '../actions';
import {
  BOLD,
  CODE,
  docOf,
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
const GUITAR = {
  id: '019a9c3e-0002-7000-8000-000000000002',
  name: 'Guitar',
  color: 'amber',
} as const;

function doc(id: string, shelfId: string, title: string) {
  return { id, shelfId, kind: 'doc', title } as const;
}

const VERBS = doc('019a9c3e-0101-7000-8000-000000000101', SPANISH.id, 'Verbs');
const IRREGULAR = doc(
  '019a9c3e-0102-7000-8000-000000000102',
  SPANISH.id,
  'Irregular verbs',
);
const CHORDS = doc(
  '019a9c3e-0201-7000-8000-000000000201',
  GUITAR.id,
  'Open chords',
);
const NOTES = doc(
  '019a9c3e-0202-7000-8000-000000000202',
  GUITAR.id,
  'notes.md',
);
const DELETED_ID = '019a9c3e-0103-7000-8000-000000000103';

const RAE = 'https://www.rae.es/';

const IS_APPLE = isApplePlatform(navigator.userAgent);
const MOD_K = IS_APPLE ? '{Meta>}k{/Meta}' : '{Control>}k{/Control}';
const MOD_CLICK = IS_APPLE ? { metaKey: true } : { ctrlKey: true };

const LINKS_BODY = docOf(
  paragraph(
    'Look a verb up on ',
    text('the RAE', link(RAE)),
    ', then practise ',
    text('the irregular ones', link(`/docs/${IRREGULAR.id}`)),
    '. The old list is ',
    text('gone', link(`/docs/${DELETED_ID}`)),
    '.',
  ),
  paragraph('Ser and estar both mean to be.'),
);

type Story = StoryObj<typeof meta>;
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

const meta = {
  title: 'Docs/Links',
  args: { content: LINKS_BODY },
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
        <ShelvesProvider
          shelves={[SPANISH, GUITAR]}
          items={[VERBS, IRREGULAR, CHORDS, NOTES]}
        >
          <SidebarProvider defaultState="closed">
            <SidebarInset>
              <Story />
            </SidebarInset>
          </SidebarProvider>
        </ShelvesProvider>
        <Toaster />
      </TooltipProvider>
    ),
  ],
  beforeEach: () => {
    mocked(saveDocAction).mockImplementation(({ version }) =>
      Promise.resolve({ ok: true, data: { version: version + 1 } }),
    );
  },
} satisfies Meta<{ content: JSONContent | null }>;

export default meta;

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

async function select(body: HTMLElement, words: string) {
  const editor = editorOf(body);
  let from = -1;
  editor.state.doc.descendants((node, position) => {
    const index = node.isText ? (node.text ?? '').indexOf(words) : -1;
    if (from === -1 && index !== -1) from = position + index;
  });
  editor
    .chain()
    .focus()
    .setTextSelection({ from, to: from + words.length })
    .run();
  await caretIn(body);
}

async function caretIn(body: HTMLElement) {
  await waitFor(() => expect(body).toHaveFocus());
}

async function caretAtTheEnd(body: HTMLElement) {
  editorOf(body).commands.focus('end');
  await caretIn(body);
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

export const LinksInADoc: Story = {
  play: async ({ canvas }) => {
    const body = await docBody(canvas);

    await expect(linkIn(body, 'the RAE')).toHaveAttribute('target', '_blank');
    await expect(linkIn(body, 'the RAE')).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
    await expect(linkIn(body, 'the irregular ones')).not.toHaveAttribute(
      'target',
    );
    await expect(
      getComputedStyle(linkIn(body, 'gone').firstElementChild ?? body)
        .textDecorationLine,
    ).toBe('line-through');
    await expect(
      linkIn(body, 'the RAE').querySelector('.line-through'),
    ).toBeNull();
  },
};

export const TheToolbarLinksTheSelectionToAnAddress: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'Ser and estar');

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Formatting' })).getByRole(
        'button',
        { name: 'Link' },
      ),
    );
    const dialog = await picker();
    await userEvent.keyboard('dle.rae.es/ser');
    await expect(
      within(dialog).getByRole('option', {
        name: 'Link to dle.rae.es/ser',
      }),
    ).toBeVisible();
    await userEvent.keyboard('{Enter}');

    await expect(linkIn(body, 'Ser and estar')).toHaveAttribute(
      'href',
      'https://dle.rae.es/ser',
    );
    await waitFor(() => expect(body).toHaveFocus());
    await expect(screen.queryByRole('dialog', { name: 'Link' })).toBeNull();
  },
};

export const ModKLinksTheSelectionToADocOnThisShelfFirst: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'estar');
    const stop = keysTakenWhile();

    await userEvent.keyboard(MOD_K);
    await expect(stop()).toEqual([true]);
    const dialog = await picker();
    await expect(
      within(dialog)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'Irregular verbsSpanish',
      'Open chordsGuitar',
      'notes.mdGuitar',
    ]);
    await userEvent.keyboard('chords{Enter}');

    await expect(linkIn(body, 'estar')).toHaveAttribute(
      'href',
      `/docs/${CHORDS.id}`,
    );
  },
};

function keysTakenWhile() {
  const taken: boolean[] = [];
  const listener = (event: KeyboardEvent) => {
    if (event.key === 'k') taken.push(event.defaultPrevented);
  };
  document.addEventListener('keydown', listener);
  return () => {
    document.removeEventListener('keydown', listener);
    return taken;
  };
}

export const ModKWithNothingSelectedIsLeftToThePalette: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);
    const stop = keysTakenWhile();

    await userEvent.keyboard(MOD_K);

    await expect(stop()).toEqual([false]);
    await expect(screen.queryByRole('dialog', { name: 'Link' })).toBeNull();
  },
};

export const TheSlashMenuPutsTheTitleOfADocAsALink: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);

    await userEvent.keyboard(' See /link');
    await userEvent.keyboard('{Enter}');
    await picker();
    await userEvent.keyboard('irreg{Enter}');
    await userEvent.keyboard(' next.');

    await expect(body).toHaveTextContent('to be. See Irregular verbs next.');
    await expect(linkIn(body, 'Irregular verbs')).toHaveAttribute(
      'href',
      `/docs/${IRREGULAR.id}`,
    );
  },
};

export const EscapeClosesThePickerAndKeepsTheText: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'Ser and estar');

    await userEvent.keyboard(MOD_K);
    await picker();
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(body).toHaveFocus());
    await expect(body.querySelectorAll('a')).toHaveLength(3);
    await expect(editorOf(body).state.selection.empty).toBe(false);
  },
};

export const TypingMarkdownMakesALink: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);

    await userEvent.keyboard(' [[the RAE](https://www.rae.es)');

    await expect(body).toHaveTextContent('both mean to be. the RAE');
    await expect(
      [...body.querySelectorAll('a')].filter(
        (anchor) => anchor.textContent === 'the RAE',
      ),
    ).toHaveLength(2);
  },
};

export const PastingAnAddressOverTheSelectionLinksIt: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'to be');

    await userEvent.paste('https://www.rae.es/ser');

    await expect(linkIn(body, 'to be')).toHaveAttribute(
      'href',
      'https://www.rae.es/ser',
    );
  },
};

export const PastingAnAddressWithNothingSelectedPastesText: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);

    await userEvent.paste(' https://www.rae.es/ser');

    await expect(body).toHaveTextContent('to be. https://www.rae.es/ser');
    await expect(body.querySelectorAll('a')).toHaveLength(3);
  },
};

export const TypingMarkdownWithoutWordsLinksTheAddress: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);

    await userEvent.keyboard(' [[](https://www.rae.es/ser)');

    await expect(body).toHaveTextContent('to be. www.rae.es/ser');
    await expect(linkIn(body, 'www.rae.es/ser')).toHaveAttribute(
      'href',
      'https://www.rae.es/ser',
    );
  },
};

export const PastingAnAddressIntoMarkdownLinksIt: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);
    await userEvent.keyboard(' [[the verb]()');
    await userEvent.keyboard('{ArrowLeft}');

    await userEvent.paste('https://www.rae.es/ser');

    await expect(body).toHaveTextContent('to be. the verb');
    await expect(linkIn(body, 'the verb')).toHaveAttribute(
      'href',
      'https://www.rae.es/ser',
    );
  },
};

export const PastingABareAddressIntoMarkdownWithoutWordsLinksIt: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);
    await userEvent.keyboard(' [[]()');
    await userEvent.keyboard('{ArrowLeft}');

    await userEvent.paste('rae.es/ser');

    await expect(body).toHaveTextContent('to be. rae.es/ser');
    await expect(linkIn(body, 'rae.es/ser')).toHaveAttribute(
      'href',
      'https://rae.es/ser',
    );
  },
};

export const PastingIntoBoldMarkdownKeepsItBold: Story = {
  args: {
    content: docOf(
      paragraph('Ser and estar both mean to be.'),
      paragraph(text('[the verb]()', BOLD)),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);
    await userEvent.keyboard('{ArrowLeft}');

    await userEvent.paste('https://www.rae.es/ser');

    await expect(linkIn(body, 'the verb')).toHaveAttribute(
      'href',
      'https://www.rae.es/ser',
    );
    await expect(body.querySelector('strong')).toHaveTextContent('the verb');
  },
};

export const PastingAnAddressIntoMarkdownInCodePastesIt: Story = {
  args: {
    content: docOf(
      paragraph('Ser and estar both mean to be.'),
      paragraph(text('[the verb]()', CODE)),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await caretAtTheEnd(body);
    await userEvent.keyboard('{ArrowLeft}');

    await userEvent.paste('https://www.rae.es/ser');

    await expect(body).toHaveTextContent('[the verb](https://www.rae.es/ser)');
    await expect(body.querySelectorAll('a')).toHaveLength(0);
  },
};

function clickOn(element: Element, keys: Partial<typeof MOD_CLICK> = {}) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const at = {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX: left + width / 2,
    clientY: top + height / 2,
    ...keys,
  };
  for (const type of ['mousedown', 'mouseup', 'click']) {
    element.dispatchEvent(new MouseEvent(type, at));
  }
}

export const ClickingADocLinkOpensTheDocAndModClickANewTab: Story = {
  play: async ({ canvas }) => {
    const body = await docBody(canvas);
    const opened = spyOn(window, 'open').mockReturnValue(null);

    clickOn(linkIn(body, 'the irregular ones'));
    await expect(getRouter().push).toHaveBeenCalledWith(
      `/docs/${IRREGULAR.id}`,
    );

    clickOn(linkIn(body, 'the irregular ones'), MOD_CLICK);
    await expect(opened).toHaveBeenCalledWith(
      `/docs/${IRREGULAR.id}`,
      '_blank',
      'noopener,noreferrer',
    );
    opened.mockRestore();
  },
};

export const ClickingAnAddressOpensItInANewTab: Story = {
  play: async ({ canvas }) => {
    const body = await docBody(canvas);
    const opened = spyOn(window, 'open').mockReturnValue(null);

    clickOn(linkIn(body, 'the RAE'));

    await expect(opened).toHaveBeenCalledWith(
      RAE,
      '_blank',
      'noopener,noreferrer',
    );
    await expect(getRouter().push).not.toHaveBeenCalled();
    opened.mockRestore();
  },
};

async function hover(
  userEvent: Parameters<NonNullable<Story['play']>>[0]['userEvent'],
  anchor: HTMLElement,
) {
  await userEvent.hover(anchor);
  return screen.findByRole('dialog', { name: 'Link' });
}

export const HoveringALinkToADocShowsItsTitleAndShelf: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    const card = await hover(userEvent, linkIn(body, 'the irregular ones'));

    await expect(card).toHaveTextContent('Irregular verbsSpanish');
    await waitFor(() =>
      expect(
        within(card).getByRole('button', { name: 'Edit link' }),
      ).toBeVisible(),
    );
    await expect(body).not.toHaveFocus();
  },
};

export const HoveringALinkToADeletedDocSaysSo: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    const card = await hover(userEvent, linkIn(body, 'gone'));

    await expect(card).toHaveTextContent('This doc was deleted');
  },
};

export const HoveringAnAddressShowsItAndRemoveUnlinks: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    const card = await hover(userEvent, linkIn(body, 'the RAE'));
    await expect(card).toHaveTextContent('www.rae.es');
    await userEvent.click(
      within(card).getByRole('button', { name: 'Remove link' }),
    );

    await expect(body).toHaveTextContent('Look a verb up on the RAE, then');
    await expect(body.querySelectorAll('a')).toHaveLength(2);
    await expect(screen.queryByRole('dialog', { name: 'Link' })).toBeNull();
  },
};

export const EditingALinkKeepsItsText: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);

    const card = await hover(userEvent, linkIn(body, 'the RAE'));
    await userEvent.click(
      within(card).getByRole('button', { name: 'Edit link' }),
    );
    const dialog = await picker();
    await expect(within(dialog).getByRole('combobox')).toHaveValue(RAE);
    await userEvent.clear(within(dialog).getByRole('combobox'));
    await userEvent.keyboard('irregular{Enter}');

    await expect(linkIn(body, 'the RAE')).toHaveAttribute(
      'href',
      `/docs/${IRREGULAR.id}`,
    );
  },
};

export const CopyingALinkGivesItsFullAddress: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    const written = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    const card = await hover(userEvent, linkIn(body, 'the irregular ones'));
    await userEvent.click(
      within(card).getByRole('button', { name: 'Copy link' }),
    );

    await expect(written).toHaveBeenCalledWith(
      `${window.location.origin}/docs/${IRREGULAR.id}`,
    );
    await expect(await screen.findByText('Link copied')).toBeInTheDocument();
    written.mockRestore();
  },
};

export const AWordThatLooksLikeAnAddressFindsTheDocFirst: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'Ser and estar');

    await userEvent.keyboard(MOD_K);
    const dialog = await picker();
    await userEvent.keyboard('notes.md');

    await expect(
      within(dialog)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['notes.mdGuitar', 'Link to notes.md']);
    await userEvent.keyboard('{Enter}');
    await expect(linkIn(body, 'Ser and estar')).toHaveAttribute(
      'href',
      `/docs/${NOTES.id}`,
    );
  },
};

export const ModKInALinkEditsItAndCanRemoveIt: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'RAE');
    editorOf(body).commands.setTextSelection(
      editorOf(body).state.selection.from,
    );

    await userEvent.keyboard(MOD_K);
    const dialog = await picker();
    await expect(within(dialog).getByRole('combobox')).toHaveValue(RAE);
    await userEvent.click(
      within(dialog).getByRole('option', { name: 'Remove link' }),
    );

    await expect(body).toHaveTextContent('Look a verb up on the RAE, then');
    await expect(body.querySelectorAll('a')).toHaveLength(2);
  },
};

export const TheLinkButtonRightAfterALinkMakesANewOne: Story = {
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, ', then');
    editorOf(body).commands.setTextSelection(
      editorOf(body).state.selection.from,
    );

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Formatting' })).getByRole(
        'button',
        { name: 'Link' },
      ),
    );
    const dialog = await picker();

    await expect(within(dialog).getByRole('combobox')).toHaveValue('');
    await expect(
      within(dialog).queryByRole('option', { name: 'Remove link' }),
    ).toBeNull();
  },
};

export const PastingAnAddressOverCodePastesIt: Story = {
  args: {
    content: docOf(
      { type: 'codeBlock', content: [text('ser()')] },
      paragraph('Ser and estar both mean to be.'),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const body = await docBody(canvas);
    await select(body, 'ser()');

    await userEvent.paste('https://www.rae.es/ser');

    await expect(body.querySelector('pre')).toHaveTextContent(
      'https://www.rae.es/ser',
    );
    await expect(body.querySelectorAll('a')).toHaveLength(0);
  },
};
