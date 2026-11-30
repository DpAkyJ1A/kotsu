import { useState } from 'react';

import type { Decision } from '../core/deck';
import type { Flight } from '../core/deck-slots';
import { AT_REST, type Release } from '../core/swipe';

type Flights = { flying: Flight[]; returning: Flight | null };

export function useFlights() {
  const [{ flying, returning }, setFlights] = useState<Flights>({
    flying: [],
    returning: null,
  });

  return {
    flights: flying,
    returning,
    send: ({ position, result }: Decision, from: Release) => {
      setFlights((now) => ({
        ...now,
        flying: [
          ...withoutFlight(now.flying, position),
          { position, result, from },
        ],
      }));
    },
    land: (position: number) => {
      setFlights((now) => ({
        ...now,
        flying: withoutFlight(now.flying, position),
      }));
    },
    bringBack: ({ position, result }: Decision) => {
      setFlights((now) =>
        now.flying.some((flight) => flight.position === position)
          ? { ...now, flying: withoutFlight(now.flying, position) }
          : { ...now, returning: { position, result, from: AT_REST } },
      );
    },
    release: () => {
      setFlights((now) => ({ ...now, returning: null }));
    },
  };
}

function withoutFlight(flights: Flight[], position: number) {
  return flights.filter((flight) => flight.position !== position);
}
