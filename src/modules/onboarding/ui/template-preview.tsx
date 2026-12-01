import { useTranslations } from 'next-intl';

import { PALETTE_COLORS } from '@/lib/palette-colors';
import { ShelfDot } from '@/modules/shelves';

import type { TemplatePreview as Preview } from '../core/template-preview';

type TemplatePreviewProps = { id: string; preview: Preview };

export function TemplatePreview({
  id,
  preview: { shelves, docs, cards },
}: TemplatePreviewProps) {
  const t = useTranslations('onboarding');
  const contents = docs > 0 ? t('contents', { docs, cards }) : null;
  const description = contents
    ? `${shelves.join(', ')}. ${contents}`
    : shelves.join(', ');

  return (
    <span className="grid content-start gap-1.5 p-3">
      {shelves.map((name, index) => (
        <span
          key={name}
          className="flex min-w-0 items-center gap-2 text-xs font-medium"
        >
          <ShelfDot color={PALETTE_COLORS[index] ?? 'slate'} />
          <span className="truncate">{name}</span>
        </span>
      ))}
      {contents && (
        <span className="mt-1 text-xs text-muted-foreground">{contents}</span>
      )}
      <span id={id} hidden>
        {description}
      </span>
    </span>
  );
}
