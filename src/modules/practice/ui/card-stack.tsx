import { cn } from 'cn';
import type { ReactNode, Ref } from 'react';

import type { DeckSlot as Slot } from '../core/deck-slots';
import { slotLeaningOf } from '../core/leaning';
import { poseOf, type Scene } from '../core/pose';
import { DeckSlot } from './deck-slot';
import { PracticeCard } from './practice-card';

export type CardSides = { question: ReactNode; answer: ReactNode };

type CardStackProps = {
  ref: Ref<HTMLDivElement>;
  slots: Slot[];
  scene: Scene;
  sides: Partial<Record<number, CardSides>>;
  revealedAt: number | null;
  onFlip: () => void;
  onLanded: (position: number) => void;
  onRelease: () => void;
};

export function CardStack({
  ref,
  slots,
  scene,
  sides,
  revealedAt,
  onFlip,
  onLanded,
  onRelease,
}: CardStackProps) {
  return (
    <div
      ref={ref}
      className={cn(
        'relative mb-5 min-h-0 w-full max-w-136 flex-1 md:h-90 md:flex-none',
        scene.drag && 'cursor-grabbing select-none',
      )}
    >
      {slots.map((slot) => {
        const { position } = slot.card;
        return (
          <DeckSlot
            key={position}
            role={slot.role}
            pose={poseOf(slot, scene)}
            isFollowing={scene.drag !== null && slot.role !== 'flying'}
            isHeldAway={scene.returning?.position === position}
            leaning={slotLeaningOf(slot, scene.lean)}
            onLanded={() => {
              onLanded(position);
            }}
            onRelease={onRelease}
          >
            {slot.role === 'blank' ? (
              <div className="size-full rounded-2xl border bg-muted" />
            ) : (
              <PracticeCard
                card={slot.card}
                question={sides[position]?.question}
                answer={sides[position]?.answer}
                isActive={slot.role === 'top'}
                isRevealed={revealedAt === position}
                onFlip={onFlip}
              />
            )}
          </DeckSlot>
        );
      })}
    </div>
  );
}
