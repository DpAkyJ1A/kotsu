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
    <div className="grid min-h-dvh grid-rows-[minmax(4rem,1fr)_auto_1fr] px-6 pb-6">
      <header className="flex items-start justify-end pt-4">{corner}</header>
      <main className="grid justify-items-center">
        <div className={cn('grid w-full max-w-sm gap-8', className)}>
          {children}
        </div>
      </main>
    </div>
  );
}
