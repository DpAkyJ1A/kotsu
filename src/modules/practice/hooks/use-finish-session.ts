import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { useActionMutation } from '@/ui/use-action-mutation';

import { finishSessionAction } from '../actions';

export function useFinishSession(id: string) {
  const router = useRouter();
  const finishSession = useActionMutation(finishSessionAction);
  const [isFinishing, startTransition] = useTransition();

  function finish() {
    startTransition(async () => {
      if (await finishSession({ id })) {
        startTransition(() => {
          router.push('/practice');
        });
      }
    });
  }

  return { isFinishing, finish };
}
