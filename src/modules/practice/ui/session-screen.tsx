'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import type { ReviewResult } from '@/lib/review-results';
import { REDUCED_MOTION, useMediaQuery } from '@/ui/use-media-query';

import { type Decision, progressOf, tallyOf } from '../core/deck';
import { deckSlotsOf } from '../core/deck-slots';
import type { Session } from '../core/session';
import { summaryOf } from '../core/summary';
import {
  AT_REST,
  type Drag,
  leanOf,
  type Release,
  releaseOf,
} from '../core/swipe';
import { useDecisionToast } from '../hooks/use-decision-toast';
import { useDeck } from '../hooks/use-deck';
import { useDeckKeys } from '../hooks/use-deck-keys';
import { useFinishSession } from '../hooks/use-finish-session';
import { useFlights } from '../hooks/use-flights';
import { usePointerSwipe } from '../hooks/use-pointer-swipe';
import { useTrackpadSwipe } from '../hooks/use-trackpad-swipe';
import { type CardSides, CardStack } from './card-stack';
import { DeckButtons } from './deck-buttons';
import { DeckTally } from './deck-tally';
import { SessionBar } from './session-bar';
import { SessionDone } from './session-done';

type SessionScreenProps = {
  session: Session;
  sides: Partial<Record<number, CardSides>>;
  undoKeys: string;
};

export function SessionScreen({
  session: saved,
  sides,
  undoKeys,
}: SessionScreenProps) {
  const t = useTranslations();
  const { session, current, lastDecision, ...deck } = useDeck(saved);
  const decisionToast = useDecisionToast();
  const { flights, returning, ...flight } = useFlights();
  const { isFinishing, finish, repeat } = useFinishSession(session.id);
  const [revealedAt, setRevealedAt] = useState<number | null>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const pointerDrag = usePointerSwipe(
    screenRef,
    stackRef,
    current?.position,
    swipe,
  );
  const trackpadDrag = useTrackpadSwipe(
    screenRef,
    stackRef,
    current?.position,
    swipe,
  );
  const drag = pointerDrag ?? trackpadDrag;
  const lean = drag && leanOf(drag);
  const isRevealed = current?.position === revealedAt;
  const isReduced = useMediaQuery(REDUCED_MOTION);
  const slots = deckSlotsOf(session, flights);
  const progress = progressOf(session);
  const tally = tallyOf(session);

  function swipe(result: ReviewResult, swiped: Drag) {
    answer(result, releaseOf(swiped));
  }

  function answer(result: ReviewResult, from: Release = AT_REST) {
    const decision = deck.answer(result, decisionToast.hide);
    if (!decision) return;
    flight.send(decision, from);
    decisionToast.show(decision, () => {
      undo(decision);
    });
  }

  function undo(decision: Decision | undefined) {
    if (!decision || isFinishing) return;
    deck.undo(decision);
    flight.bringBack(decision);
    setRevealedAt(null);
    decisionToast.hide();
  }

  function toggleAnswer() {
    if (current) setRevealedAt(isRevealed ? null : current.position);
  }

  useDeckKeys((command) => {
    switch (command.type) {
      case 'answer':
        answer(command.result);
        return;
      case 'toggleAnswer':
        toggleAnswer();
        return;
      case 'undo':
        undo(lastDecision);
        return;
      default:
        command satisfies never;
    }
  });

  return (
    <div
      ref={screenRef}
      data-hides-tab-bar
      data-no-swipe-back
      className="flex flex-1 flex-col max-md:h-dvh"
    >
      <SessionBar
        title={session.presetName ?? t('nav.practice')}
        progress={progress}
        undoKeys={undoKeys}
        leaning={lean}
        canSkip={current !== undefined}
        canUndo={lastDecision !== undefined && !isFinishing}
        onSkip={() => {
          answer('skip');
        }}
        onUndo={() => {
          undo(lastDecision);
        }}
      />
      {slots.length > 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-clip px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:justify-center md:gap-6 md:px-6">
          <CardStack
            ref={stackRef}
            slots={slots}
            scene={{ drag, lean, flights, returning, isReduced }}
            sides={sides}
            revealedAt={revealedAt}
            onFlip={toggleAnswer}
            onLanded={flight.land}
            onRelease={flight.release}
          />
          <DeckTally {...tally} />
          <DeckButtons
            tally={tally}
            leaning={lean}
            isRevealed={isRevealed}
            onAnswer={answer}
            onToggleAnswer={toggleAnswer}
          />
        </div>
      ) : (
        <SessionDone
          summary={summaryOf(session)}
          isFinishing={isFinishing}
          onFinish={finish}
          onRepeat={repeat}
        />
      )}
    </div>
  );
}
