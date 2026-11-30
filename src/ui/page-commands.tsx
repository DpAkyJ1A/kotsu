'use client';

import { createContext, type ReactNode, use, useEffect, useState } from 'react';

const PageCommandsContext = createContext<ReactNode>(null);

const SetPageCommandsContext = createContext<
  ((commands: ReactNode) => void) | null
>(null);

export function PageCommandsProvider({ children }: { children: ReactNode }) {
  const [commands, setCommands] = useState<ReactNode>(null);

  return (
    <SetPageCommandsContext value={setCommands}>
      <PageCommandsContext value={commands}>{children}</PageCommandsContext>
    </SetPageCommandsContext>
  );
}

export function usePageCommands(commands: ReactNode) {
  const setCommands = use(SetPageCommandsContext);

  useEffect(() => {
    setCommands?.(commands);
    return () => {
      setCommands?.(null);
    };
  }, [setCommands, commands]);
}

export function usePageCommandsShown() {
  return use(PageCommandsContext);
}
