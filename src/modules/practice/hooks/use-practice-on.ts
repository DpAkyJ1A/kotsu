import { mostCardsFrom, type SetRef } from '../core/selection';
import { usePracticeOptions } from './use-practice-options';
import { useStartSession } from './use-start-session';

export function usePracticeOn(set: SetRef) {
  const { options } = usePracticeOptions();
  const { isStarting, start } = useStartSession();

  function startOn(cardsInSet: number) {
    start([{ ...set, count: mostCardsFrom(cardsInSet) }], options);
  }

  return { isStarting, start: startOn };
}
