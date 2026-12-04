import { useTranslations } from 'next-intl';

import { FEATURE_STATUSES, type FeatureStatus } from '../core/features';

export function StatusLegend() {
  const t = useTranslations('landing.status');

  return (
    <ul
      aria-hidden
      className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] font-semibold text-muted-foreground"
    >
      {FEATURE_STATUSES.map((status) => (
        <li key={status} className="flex items-center gap-2">
          <Swatch status={status} />
          {t(status)}
        </li>
      ))}
    </ul>
  );
}

function Swatch({ status }: { status: FeatureStatus }) {
  if (status === 'ready') {
    return (
      <span className="h-3 w-4 rounded-[4px] bg-card shadow-xs ring-1 ring-foreground/15" />
    );
  }
  if (status === 'building') {
    return (
      <span className="h-3 w-4 rounded-[4px] border border-dashed border-blue-foreground bg-blue" />
    );
  }
  return (
    <svg
      width="18"
      height="14"
      viewBox="0 0 18 14"
      aria-hidden
      className="fill-none stroke-current stroke-[1.2]"
    >
      <path d="M1.5 2.2 Q9 1.4 16.6 2 M16.2 1.6 Q16.8 7 16.3 12.4 M16.6 12 Q9 12.8 1.4 12.1 M1.8 12.5 Q1.2 7 1.9 1.6" />
    </svg>
  );
}
