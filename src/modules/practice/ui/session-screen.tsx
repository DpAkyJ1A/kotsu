'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';

import type { ReviewResult } from '@/lib/review-results';

import { cardsBehind, type Decision, progressOf, tallyOf } from '../core/deck';
import type { Session } from '../core/session';
import { useDecisionToast } from '../hooks/use-decision-toast';
import { useDeck } from '../hooks/use-deck';
import { useDeckKeys } from '../hooks/use-deck-keys';
import { useFinishSession } from '../hooks/use-finish-session';
import { CardStack } from './card-stack';
import { DeckButtons } from './deck-buttons';
import { DeckTally } from './deck-tally';
import { PracticeCard } from './practice-card';
import { SessionBar } from './session-bar';
import { SessionDone } from './session-done';

type CardSides = { question: ReactNode; answer: ReactNode };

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
  const { isFinishing, finish } = useFinishSession(session.id);
  const [revealedAt, setRevealedAt] = useState<number | null>(null);
  const isRevealed = current?.position === revealedAt;
  const progress = progressOf(session);
  const tally = tallyOf(session);

  function answer(result: ReviewResult) {
    const decision = deck.answer(result, decisionToast.hide);
    if (decision) {
      decisionToast.show(decision, () => {
        undo(decision);
      });
    }
  }

  function undo(decision: Decision | undefined) {
    if (!decision || isFinishing) return;
    deck.undo(decision);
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
    <div data-hides-tab-bar className="flex flex-1 flex-col max-md:h-dvh">
      <SessionBar
        title={session.presetName ?? t('nav.practice')}
        progress={progress}
        undoKeys={undoKeys}
        canSkip={current !== undefined}
        canUndo={lastDecision !== undefined && !isFinishing}
        onSkip={() => {
          answer('skip');
        }}
        onUndo={() => {
          undo(lastDecision);
        }}
      />
      {current ? (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-4 px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:justify-center md:gap-6 md:px-6">
          <CardStack cardsBehind={cardsBehind(session)}>
            <PracticeCard
              key={current.position}
              card={current}
              question={sides[current.position]?.question}
              answer={sides[current.position]?.answer}
              isRevealed={isRevealed}
              onFlip={toggleAnswer}
            />
          </CardStack>
          <DeckTally {...tally} />
          <DeckButtons
            tally={tally}
            isRevealed={isRevealed}
            onAnswer={answer}
            onToggleAnswer={toggleAnswer}
          />
        </div>
      ) : (
        <SessionDone
          cards={progress.total}
          isFinishing={isFinishing}
          onFinish={finish}
        />
      )}
    </div>
  );
}
