import { PlayIcon } from '@/ui/icons';
import { Kbd } from '@/ui/kbd';

export const START_SHORTCUT = 'Meta+Enter Control+Enter';

export function StartKeys({ keys }: { keys: string }) {
  return (
    <span className="flex items-center gap-2">
      <Kbd
        aria-hidden
        className="bg-primary-foreground/20 text-primary-foreground max-md:hidden"
      >
        {keys}
      </Kbd>
      <PlayIcon />
    </span>
  );
}
