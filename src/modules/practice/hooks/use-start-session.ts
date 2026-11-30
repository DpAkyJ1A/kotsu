import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { v7 as uuidv7 } from 'uuid';

import { useActionMutation } from '@/ui/use-action-mutation';

import { startSessionAction } from '../actions';
import type { PracticeOptions } from '../core/options';
import type { Selection } from '../core/selection';

export function useStartSession() {
  const router = useRouter();
  const startSession = useActionMutation(startSessionAction);
  const [isStarting, startTransition] = useTransition();

  function start(selection: Selection, options: PracticeOptions) {
    startTransition(async () => {
      const id = uuidv7();
      if (await startSession({ id, sources: [...selection], ...options })) {
        startTransition(() => {
          router.push(`/practice/${id}`);
        });
      }
    });
  }

  return { isStarting, start };
}
