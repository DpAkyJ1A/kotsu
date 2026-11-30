import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { v7 as uuidv7 } from 'uuid';

import { useActionMutation } from '@/ui/use-action-mutation';

import { finishSessionAction, repeatSessionAction } from '../actions';

export function useFinishSession(sessionId: string) {
  const router = useRouter();
  const finishSession = useActionMutation(finishSessionAction);
  const repeatSession = useActionMutation(repeatSessionAction);
  const [isFinishing, startTransition] = useTransition();

  function finish() {
    startTransition(async () => {
      if (await finishSession({ id: sessionId })) {
        startTransition(() => {
          router.push('/practice');
        });
      }
    });
  }

  function repeat() {
    startTransition(async () => {
      const id = uuidv7();
      if (await repeatSession({ sessionId, id })) {
        startTransition(() => {
          router.push(`/practice/${id}`);
        });
      }
    });
  }

  return { isFinishing, finish, repeat };
}
