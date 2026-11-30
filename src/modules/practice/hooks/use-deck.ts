import { startTransition, useOptimistic, useState } from 'react';

import type { ReviewResult } from '@/lib/review-results';
import { useActionMutation } from '@/ui/use-action-mutation';

import { answerCardAction, undoAnswerAction } from '../actions';
import {
  currentCardOf,
  type Decision,
  decisionOn,
  withResult,
} from '../core/deck';
import type { Session } from '../core/session';

export function useDeck(saved: Session) {
  const [session, showResult] = useOptimistic(saved, withResult);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const answerCard = useActionMutation(answerCardAction);
  const undoAnswer = useActionMutation(undoAnswerAction);
  const current = currentCardOf(session);

  function answer(result: ReviewResult, onRefused: () => void) {
    if (!current) return null;
    const decision = decisionOn(current, result);
    setDecisions((all) => [...all, decision]);
    startTransition(async () => {
      const { position } = decision;
      showResult({ position, result, answeredAt: new Date() });
      if (!(await answerCard({ sessionId: session.id, position, result }))) {
        setDecisions((all) => all.filter((each) => each !== decision));
        onRefused();
      }
    });
    return decision;
  }

  function undo(decision: Decision) {
    setDecisions((all) => all.filter((each) => each !== decision));
    startTransition(async () => {
      const { position, previousStatus } = decision;
      showResult({ position, result: null, answeredAt: null });
      await undoAnswer({ sessionId: session.id, position, previousStatus });
    });
  }

  return { session, current, lastDecision: decisions.at(-1), answer, undo };
}
