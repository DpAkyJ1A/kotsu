import { cn } from 'cn';
import type { ReactNode } from 'react';

type CenteredScreenProps = {
  corner: ReactNode;
  className?: string;
  children: ReactNode;
};

export function CenteredScreen({
  corner,
  className,
  children,
}: CenteredScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col px-6 pb-6 after:grow after:basis-0">
      <header className="flex min-h-16 grow basis-0 items-start justify-end pt-4">
        {corner}
      </header>
      <main className="grid justify-items-center">
        <div className={cn('grid w-full max-w-sm gap-8', className)}>
          {children}
        </div>
      </main>
    </div>
  );
}
