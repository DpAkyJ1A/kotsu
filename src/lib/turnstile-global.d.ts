import type { Turnstile } from './turnstile';

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
