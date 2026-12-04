import { Skeleton } from '@/ui/skeleton';

const ROWS = [
  { name: 'w-1/2', detail: 'w-1/3' },
  { name: 'w-2/5', detail: 'w-1/4' },
];

type ListSkeletonProps = { label: string };

export function ListSkeleton({ label }: ListSkeletonProps) {
  return (
    <div role="status" className="divide-y rounded-xl border">
      <span className="sr-only">{label}</span>
      {ROWS.map(({ name, detail }) => (
        <div key={name} className="flex items-center gap-3 py-3 pr-4 pl-3">
          <Skeleton className="size-9 shrink-0 rounded-lg" />
          <div className="grid flex-1 gap-2">
            <Skeleton className={`h-3.5 ${name}`} />
            <Skeleton className={`h-3 ${detail}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
