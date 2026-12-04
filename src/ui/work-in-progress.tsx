import { cn } from 'cn';

import { KotsuBee } from './kotsu-bee';

type WorkInProgressProps = {
  title: string;
  description: string;
  plans: string[];
};

export function WorkInProgress({
  title,
  description,
  plans,
}: WorkInProgressProps) {
  return (
    <div
      data-slot="work-in-progress"
      className="flex flex-1 flex-col items-center justify-center px-6 pt-4 pb-16 text-center"
    >
      <BeeMeadow />
      <h2 className="mt-4 text-xl font-bold tracking-tight text-balance">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-balance text-muted-foreground">
        {description}
      </p>
      <ul className="mt-5 flex max-w-lg flex-wrap justify-center gap-2">
        {plans.map((plan) => (
          <li
            key={plan}
            className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold"
          >
            {plan}
          </li>
        ))}
      </ul>
    </div>
  );
}

const GROUND = 262;
const BEE_SIZE = 70;
const BEE_ON_THE_MIDDLE_FLOWER = {
  across: 'translate(204 0)',
  down: 'translate(0 36)',
};

const FLOWERS = [
  {
    x: 90,
    top: 150,
    lean: 6,
    petal: 'fill-petal-pink',
    nod: 'motion-safe:animate-meadow-nod-1',
    pollen: 'motion-safe:animate-meadow-pollen-1',
  },
  {
    x: 240,
    top: 110,
    lean: -8,
    petal: 'fill-petal-violet',
    nod: 'motion-safe:animate-meadow-nod-2',
    pollen: 'motion-safe:animate-meadow-pollen-2',
  },
  {
    x: 390,
    top: 165,
    lean: 5,
    petal: 'fill-petal-amber',
    nod: 'motion-safe:animate-meadow-nod-3',
    pollen: 'motion-safe:animate-meadow-pollen-3',
  },
];

const PETALS = [
  { dx: 0, dy: -12 },
  { dx: 11.4, dy: -3.7 },
  { dx: 7.1, dy: 9.7 },
  { dx: -7.1, dy: 9.7 },
  { dx: -11.4, dy: -3.7 },
];

const POLLEN = [
  { dx: -8, dy: -14, r: 2.2 },
  { dx: 3, dy: -18, r: 1.8 },
  { dx: 10, dy: -11, r: 2 },
];

function BeeMeadow() {
  return (
    <svg
      viewBox="0 -30 480 300"
      aria-hidden
      className="h-auto w-full max-w-120 overflow-visible [&_[data-slot=bee-wings]]:origin-bottom [&_[data-slot=bee-wings]]:transform-fill motion-safe:[&_[data-slot=bee-wings]]:animate-bee-wings"
    >
      <path
        d={['M24', GROUND, 'Q240', GROUND - 8, '456', GROUND].join(' ')}
        className="fill-none stroke-muted-foreground/30 stroke-2"
        strokeLinecap="round"
      />
      {FLOWERS.map((flower) => (
        <Flower key={flower.x} {...flower} />
      ))}
      <g
        transform={BEE_ON_THE_MIDDLE_FLOWER.across}
        className="motion-safe:animate-meadow-bee-x"
      >
        <g
          transform={BEE_ON_THE_MIDDLE_FLOWER.down}
          className="motion-safe:animate-meadow-bee-y"
        >
          <g className="origin-center transform-fill motion-safe:animate-meadow-bee-turn">
            <g className="motion-safe:animate-bee-hover">
              <KotsuBee size={BEE_SIZE} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

type FlowerProps = (typeof FLOWERS)[number];

function Flower({ x, top, lean, petal, nod, pollen }: FlowerProps) {
  const middle = (GROUND + top) / 2;

  return (
    <>
      <g className={cn('origin-bottom transform-fill', nod)}>
        <path
          d={[
            ['M', x, GROUND],
            ['C', x + lean, middle + 18],
            [x - lean, middle - 10],
            [x, top + 8],
          ]
            .flat()
            .join(' ')}
          className="fill-none stroke-stem stroke-3"
          strokeLinecap="round"
        />
        <path
          d={[
            'M',
            x,
            middle + 14,
            'c8 -10 20 -12 26 -8 c-6 10 -16 13 -26 8Z',
          ].join(' ')}
          className="fill-stem opacity-80"
        />
        {PETALS.map(({ dx, dy }) => (
          <circle
            key={[dx, dy].join()}
            cx={x + dx}
            cy={top + dy}
            r={10.5}
            className={petal}
          />
        ))}
        <circle cx={x} cy={top} r={8} className="fill-flower-heart" />
      </g>
      <g className={cn('fill-flower-heart opacity-0', pollen)}>
        {POLLEN.map(({ dx, dy, r }) => (
          <circle key={[dx, dy].join()} cx={x + dx} cy={top + dy} r={r} />
        ))}
      </g>
    </>
  );
}
