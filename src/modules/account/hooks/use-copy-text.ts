import { useEffect, useRef, useState } from 'react';

export type CopyState = 'idle' | 'copied' | 'failed';

const SHOWS_THE_RESULT_FOR_MS = 2000;

export function useCopyText() {
  const [state, setState] = useState<CopyState>('idle');
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(resetTimer.current);
    },
    [],
  );

  function show(result: CopyState) {
    setState(result);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      setState('idle');
    }, SHOWS_THE_RESULT_FOR_MS);
  }

  function copy(text: string) {
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => {
          show('copied');
        },
        () => {
          show('failed');
        },
      );
  }

  return { state, copy };
}
