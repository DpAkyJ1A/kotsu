'use client';

import type { Editor, Range } from '@tiptap/core';
import type { EditorView } from '@tiptap/pm/view';
import { useEditorState } from '@tiptap/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { docIdIn, docPath } from '@/lib/doc-path';
import { ShelfDot, useDocPlaces } from '@/modules/shelves';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/ui/command';
import { FileTextIcon, GlobeIcon, Link2OffIcon } from '@/ui/icons';
import { Popover, PopoverAnchor, PopoverContent } from '@/ui/popover';

import { docsToLinkTo } from '../core/docs-to-link';
import { hrefAt, linkTo, unlink } from '../core/link-commands';
import {
  linkHrefFrom,
  shownAddress,
  startsWithAScheme,
} from '../core/link-href';
import { closeLinkPicker, LINK_PICKER } from '../core/link-picker';

type Here = { docId: string; shelfId: string };

type LinkPickerProps = { editor: Editor | null; here: Here };

export function LinkPicker({ editor, here }: LinkPickerProps) {
  const range = useEditorState({
    editor,
    selector: (snapshot) =>
      snapshot.editor && LINK_PICKER.getState(snapshot.editor.state),
  });
  if (!editor || !range) return null;
  return <LinkPickerPopover editor={editor} range={range} here={here} />;
}

type LinkPickerPopoverProps = { editor: Editor; range: Range; here: Here };

function LinkPickerPopover({ editor, range, here }: LinkPickerPopoverProps) {
  const t = useTranslations('docs.link');
  const places = useDocPlaces();
  const [query, setQuery] = useState(() => typedAddressAt(editor, range));
  const href = linkHrefFrom(query, window.location.origin);
  const docs = docsToLinkTo(places, query, here);
  const isALinkAlready = hrefAt(editor.state, range.from) !== null;
  const isAddressFirst = docs.length === 0 || startsWithAScheme(query);
  const anchor = {
    current: { getBoundingClientRect: () => rectOf(editor.view, range) },
  };

  const link = (target: { href: string; text: string }) => {
    closeLinkPicker(editor);
    linkTo(editor, range, target);
  };

  const address = href && (
    <CommandItem
      value="address"
      onSelect={() => {
        link({ href, text: query.trim() });
      }}
    >
      <GlobeIcon />
      <span className="truncate">
        {t('linkTo', { address: shownAddress(href) })}
      </span>
    </CommandItem>
  );

  return (
    <Popover
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) closeLinkPicker(editor);
      }}
    >
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        aria-label={t('picker')}
        align="start"
        className="w-80 overflow-hidden p-0"
        onEscapeKeyDown={() => editor.commands.focus()}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
        }}
      >
        <Command label={t('picker')} shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={t('placeholder')}
          />
          <CommandList label={t('results')} className="max-h-72">
            <CommandEmpty>{t('noDocs')}</CommandEmpty>
            {isAddressFirst && address}
            {docs.length > 0 && (
              <CommandGroup heading={t('docs')}>
                {docs.map(({ doc, shelf }) => (
                  <CommandItem
                    key={doc.id}
                    value={doc.id}
                    className="group"
                    onSelect={() => {
                      link({ href: docPath(doc.id), text: doc.title });
                    }}
                  >
                    <FileTextIcon />
                    <span className="min-w-0 flex-1 truncate">{doc.title}</span>
                    <span className="flex max-w-32 shrink-0 items-center gap-1.5 text-xs text-muted-foreground group-aria-selected:text-foreground/75">
                      <ShelfDot color={shelf.color} />
                      <span className="truncate">{shelf.name}</span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {!isAddressFirst && address}
            {isALinkAlready && (
              <CommandItem
                value="remove"
                onSelect={() => {
                  closeLinkPicker(editor);
                  unlink(editor, range);
                }}
              >
                <Link2OffIcon />
                {t('remove')}
              </CommandItem>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function typedAddressAt(editor: Editor, { from }: Range) {
  const href = hrefAt(editor.state, from);
  return href !== null && docIdIn(href) === null ? href : '';
}

function rectOf(view: EditorView, { from, to }: Range) {
  const start = view.coordsAtPos(from);
  const end = view.coordsAtPos(to);
  return new DOMRect(start.left, start.top, 0, end.bottom - start.top);
}
