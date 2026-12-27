import { createContext } from 'react';

export const CaptchaSiteKeyContext = createContext<string | undefined>(
  undefined,
);
