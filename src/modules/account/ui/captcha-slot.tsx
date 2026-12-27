import type { Ref } from 'react';

export function CaptchaSlot({ ref }: { ref: Ref<HTMLDivElement> }) {
  return <div ref={ref} className="absolute data-interactive:static" />;
}
