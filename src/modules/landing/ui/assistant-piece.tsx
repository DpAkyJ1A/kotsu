import { cn } from 'cn';
import { useTranslations } from 'next-intl';

const NEW_CARDS = [
  { x: 41, delay: '[animation-delay:0ms]' },
  { x: 59, delay: '[animation-delay:90ms]' },
  { x: 77, delay: '[animation-delay:180ms]' },
  { x: 95, delay: '[animation-delay:270ms]' },
  { x: 113, delay: '[animation-delay:360ms]' },
] as const;

type AssistantPieceProps = { taps: number };

export function AssistantPiece({ taps }: AssistantPieceProps) {
  const t = useTranslations('landing.samples');

  return (
    <div className="relative rounded-xl blueprint text-blue-foreground ring-1 ring-blue-foreground/30">
      <Tape className="-top-2 -left-3.5 -rotate-32" />
      <Tape className="-top-2 -right-3.5 rotate-28" />
      <svg
        width="260"
        height="168"
        viewBox="0 0 260 168"
        className="overflow-visible"
      >
        <g className="fill-none stroke-current stroke-1 opacity-50">
          <path d="M56 12 V18 M242 12 V18 M56 15 H242" />
          <path d="M18 102 H24 M18 132 H24 M21 102 V132" />
        </g>
        <text
          x="149"
          y="11"
          textAnchor="middle"
          className="fill-current text-[9.5px] font-semibold opacity-70"
        >
          {'MCP'}
        </text>
        <g className="fill-none stroke-current stroke-[1.4] [stroke-dasharray:5_5] [stroke-linecap:round] motion-safe:animate-blueprint-march">
          <rect x="56" y="22" width="186" height="34" rx="12" />
          <path d="M148 62 C148 78 86 76 86 94" />
          <path d="M80 88 l6 7 6 -7" />
          <rect
            x="30"
            y="108"
            width="96"
            height="24"
            rx="7"
            className="opacity-50"
          />
          <rect x="36" y="102" width="96" height="24" rx="7" />
        </g>
        <text
          x="149"
          y="44"
          textAnchor="middle"
          className="fill-current text-[12px] font-semibold"
        >
          {t('assistantPrompt')}
        </text>
        <text
          x="142"
          y="119"
          className="fill-current text-[12px] font-semibold"
        >
          {t('assistantResult')}
        </text>
        {taps > 0 && (
          <g key={taps} className="fill-current">
            {NEW_CARDS.map(({ x, delay }) => (
              <rect
                key={x}
                x={x}
                y="106"
                width="14"
                height="16"
                rx="3"
                className={cn(
                  'origin-center opacity-70 transform-fill motion-safe:animate-blueprint-card',
                  delay,
                )}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

function Tape({ className }: { className: string }) {
  return (
    <span className={cn('absolute z-1 h-[18px] w-[54px] bg-tape', className)} />
  );
}
