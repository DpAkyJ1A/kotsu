import { cn } from 'cn';

import type { TokenScope } from '@/lib/token-scopes';
import { KotsuBee } from '@/ui/kotsu-bee';

import type { AssistantId } from '../core/mcp-setup';
import { AssistantLogo } from './assistant-logo';

type ConnectSceneProps = {
  assistant: AssistantId | null;
  name: string;
  access: TokenScope;
  isConnecting: boolean;
};

const MIRRORED_PATH = 'translate(384 0) scale(-1 1)';

export function ConnectScene({
  assistant,
  name,
  access,
  isConnecting,
}: ConnectSceneProps) {
  return (
    <svg
      viewBox="0 0 400 126"
      aria-hidden
      className="h-auto w-full max-w-[min(21.25rem,40vh)] overflow-visible"
    >
      <g transform="translate(-5.5 -10)">
        <path
          d="M112 90 C150 46 236 40 274 74"
          transform={access === 'read' ? MIRRORED_PATH : undefined}
          className="fill-none stroke-primary/75 stroke-[3.5] [stroke-dasharray:0.1_9.9] [stroke-linecap:round] motion-safe:animate-connect-path"
        />
        <AssistantTile assistant={assistant} name={name} />
        <CardStack />
        <FlyingBee access={access} isConnecting={isConnecting} />
      </g>
    </svg>
  );
}

function AssistantTile({
  assistant,
  name,
}: Pick<ConnectSceneProps, 'assistant' | 'name'>) {
  return (
    <>
      <rect
        x="6"
        y="42"
        width="92"
        height="92"
        rx="25"
        className="fill-muted"
      />
      {assistant ? (
        <AssistantLogo id={assistant} x="29" y="65" width="46" height="46" />
      ) : (
        <text
          x="52"
          y="101"
          textAnchor="middle"
          className="fill-current text-[36px] font-bold"
        >
          {name.charAt(0).toUpperCase()}
        </text>
      )}
    </>
  );
}

const STACKED_CARDS = [
  {
    place: 'translate(320 92) rotate(-15)',
    paper: 'fill-amber',
    ink: 'stroke-amber-foreground',
  },
  {
    place: 'translate(343 85)',
    paper: 'fill-green',
    ink: 'stroke-green-foreground',
  },
  {
    place: 'translate(367 92) rotate(15)',
    paper: 'fill-violet',
    ink: 'stroke-violet-foreground',
  },
];

function CardStack() {
  return STACKED_CARDS.map(({ place, paper, ink }) => (
    <g key={place} transform={place}>
      <rect
        x="-29"
        y="-38"
        width="58"
        height="76"
        rx="11"
        className={cn('stroke-background stroke-[3.5]', paper)}
      />
      <path
        d="M-15 -19H7M-15 -7H15M-15 5H2"
        strokeLinecap="round"
        className={cn('fill-none stroke-[4.5]', ink)}
      />
    </g>
  ));
}

function FlyingBee({
  access,
  isConnecting,
}: Pick<ConnectSceneProps, 'access' | 'isConnecting'>) {
  const isReading = access === 'read';

  return (
    <g
      className={cn(
        'motion-safe:transition-[translate] motion-safe:duration-700 motion-safe:ease-in-out',
        isConnecting &&
          (isReading
            ? 'translate-x-[-62px] translate-y-[12px]'
            : 'translate-x-[46px] translate-y-[12px]'),
      )}
    >
      <g
        className={cn(
          'motion-safe:animate-connect-bee-arrive',
          isReading
            ? '[--connect-bee-from:112px]'
            : '[--connect-bee-from:-112px]',
        )}
      >
        <g transform="translate(199 48)">
          <g
            className={cn(
              'motion-safe:transition-[scale] motion-safe:duration-300',
              isReading && '-scale-x-100',
            )}
          >
            <g
              className={cn(
                '[&_[data-slot=bee-wings]]:origin-bottom [&_[data-slot=bee-wings]]:transform-fill',
                isConnecting
                  ? 'motion-safe:animate-bee-hover motion-safe:[&_[data-slot=bee-wings]]:animate-bee-wings'
                  : 'motion-safe:animate-connect-bee-hover motion-safe:[&_[data-slot=bee-wings]]:animate-connect-bee-wings',
              )}
            >
              <CarriedCard access={access} isConnecting={isConnecting} />
              <g transform="translate(-41 -42)">
                <KotsuBee size={84} />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function CarriedCard({
  access,
  isConnecting,
}: Pick<ConnectSceneProps, 'access' | 'isConnecting'>) {
  const isGiven = access === 'read_write' && isConnecting;

  return (
    <g
      className={cn(
        'motion-safe:transition-opacity',
        access === 'read' && 'opacity-0',
      )}
    >
      <path
        d="M-9 32L-11 49M11 32L13 49"
        strokeLinecap="round"
        className={cn(
          'fill-none stroke-muted-foreground stroke-[1.6] motion-safe:transition-opacity',
          isGiven && 'opacity-0 motion-safe:delay-[650ms]',
        )}
      />
      <g
        className={cn(
          'motion-safe:transition-[translate,opacity] motion-safe:duration-500',
          isGiven &&
            'translate-x-[70px] translate-y-[-28px] opacity-0 motion-safe:delay-[650ms,950ms]',
        )}
      >
        <rect
          x="-16"
          y="47"
          width="34"
          height="27"
          rx="6"
          className="fill-violet stroke-background stroke-[2.5]"
        />
        <path
          d="M-8 57H7M-8 64H3"
          strokeLinecap="round"
          className="fill-none stroke-violet-foreground stroke-[2.6]"
        />
      </g>
    </g>
  );
}
