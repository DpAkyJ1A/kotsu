import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';

import type { TokenScope } from '@/lib/token-scopes';
import { CheckIcon, XIcon } from '@/ui/icons';

type AccessSummaryProps = { name: string; access: TokenScope };

export function AccessSummary({ name, access }: AccessSummaryProps) {
  const t = useTranslations('connect');

  return (
    <div className="grid gap-4 rounded-2xl bg-muted/50 px-5 py-4.5 text-left">
      <Abilities title={t('can', { name })}>
        <Allowed>{t('read')}</Allowed>
        {access === 'read_write' && <Allowed>{t('add')}</Allowed>}
      </Abilities>
      <Abilities title={t('cannot', { name })}>
        {access === 'read' && <Refused>{t('add')}</Refused>}
        <Refused>{t('delete')}</Refused>
      </Abilities>
    </div>
  );
}

function Abilities({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <div className="grid gap-2">
      <h2 id={titleId} className="font-bold wrap-anywhere">
        {title}
      </h2>
      <ul aria-labelledby={titleId} className="grid gap-2">
        {children}
      </ul>
    </div>
  );
}

function Allowed({ children }: { children: ReactNode }) {
  return (
    <li className="flex animate-fade-in gap-2.5">
      <CheckIcon className="mt-0.75 size-4.5 stroke-[2.6] text-green-foreground" />
      {children}
    </li>
  );
}

function Refused({ children }: { children: ReactNode }) {
  return (
    <li className="flex animate-fade-in gap-2.5 text-muted-foreground">
      <XIcon className="mt-0.75 size-4.5 stroke-[2.6]" />
      {children}
    </li>
  );
}
