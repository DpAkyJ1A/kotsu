'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { docIdIn } from '@/lib/doc-path';
import { ShelfDot, useDocPlaces } from '@/modules/shelves';
import { IconButton } from '@/ui/icon-button';
import {
  CircleAlertIcon,
  CopyIcon,
  FileTextIcon,
  GlobeIcon,
  Link2OffIcon,
  PencilIcon,
} from '@/ui/icons';
import { Popover, PopoverAnchor, PopoverContent } from '@/ui/popover';
import { toast } from '@/ui/toast';

import { linkRangeAt, unlink } from '../core/link-commands';
import { shownAddress } from '../core/link-href';
import { openLinkPicker } from '../core/link-picker';
import { useHoveredLink } from '../hooks/use-hovered-link';

type LinkCardProps = { editor: Editor | null };

export function LinkCard({ editor }: LinkCardProps) {
  const t = useTranslations('docs.link');
  const hovered = useHoveredLink(editor);
  const { link } = hovered;
  if (!editor || !link) return null;

  const href = link.getAttribute('href') ?? '';
  const rangeOfTheLink = () =>
    linkRangeAt(editor.state, editor.view.posAtDOM(link, 0));
  const act = (action: () => void) => () => {
    hovered.hide();
    action();
  };

  return (
    <Popover
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) hovered.hide();
      }}
    >
      <PopoverAnchor virtualRef={{ current: link }} />
      <PopoverContent
        aria-label={t('picker')}
        align="start"
        className="flex w-auto max-w-80 items-center gap-0.5 p-1"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
        }}
        onPointerEnter={hovered.stay}
        onPointerLeave={hovered.leave}
      >
        <LinkPlace href={href} />
        <IconButton
          size="sm"
          label={t('edit')}
          onClick={act(() => {
            const range = rangeOfTheLink();
            if (range) openLinkPicker(editor, range);
          })}
        >
          <PencilIcon />
        </IconButton>
        <IconButton
          size="sm"
          label={t('copy')}
          onClick={act(() => {
            void navigator.clipboard
              .writeText(new URL(href, window.location.origin).href)
              .then(
                () => toast(t('copied')),
                () => toast.error(t('copyFailed')),
              );
          })}
        >
          <CopyIcon />
        </IconButton>
        <IconButton
          size="sm"
          label={t('remove')}
          onClick={act(() => {
            const range = rangeOfTheLink();
            if (range) unlink(editor, range);
          })}
        >
          <Link2OffIcon />
        </IconButton>
      </PopoverContent>
    </Popover>
  );
}

function LinkPlace({ href }: { href: string }) {
  const t = useTranslations('docs.link');
  const places = useDocPlaces();
  const docId = docIdIn(href);
  if (docId === null) {
    return (
      <Place icon={<GlobeIcon />}>
        <span className="truncate">{shownAddress(href)}</span>
      </Place>
    );
  }
  const place = places.find(({ doc }) => doc.id === docId);
  if (!place) {
    return (
      <Place icon={<CircleAlertIcon />}>
        <span className="text-muted-foreground">{t('deleted')}</span>
      </Place>
    );
  }
  return (
    <Place icon={<FileTextIcon />}>
      <span className="truncate font-medium">{place.doc.title}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <ShelfDot color={place.shelf.color} />
        <span className="truncate">{place.shelf.name}</span>
      </span>
    </Place>
  );
}

function Place({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 px-2 text-sm [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
      {icon}
      <span className="flex min-w-0 flex-col">{children}</span>
    </span>
  );
}
