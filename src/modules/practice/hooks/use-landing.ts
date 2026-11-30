import { useEffect, useEffectEvent } from 'react';

export const FLIGHT_MS = 300;

export function useLanding(isFlying: boolean, onLanded: () => void) {
  const land = useEffectEvent(onLanded);

  useEffect(() => {
    if (!isFlying) return;
    const landing = setTimeout(() => {
      land();
    }, FLIGHT_MS);
    return () => {
      clearTimeout(landing);
    };
  }, [isFlying]);
}
