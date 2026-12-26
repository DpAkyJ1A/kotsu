'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { TokenScope } from '@/lib/token-scopes';
import { Button } from '@/ui/button';

import {
  accessOptions,
  type ConnectRequest,
  isThisComputer,
} from '../core/connect-request';
import { AccessPicker } from './access-picker';

type ConnectAssistantProps = {
  request: ConnectRequest;
  onAnswer: (access: TokenScope | null) => Promise<void>;
};

export function ConnectAssistant({ request, onAnswer }: ConnectAssistantProps) {
  const t = useTranslations('connect');
  const [access, setAccess] = useState(request.access);
  const [isPending, startTransition] = useTransition();
  const { returnsTo } = request;

  function handleAnswer(answer: TokenScope | null) {
    startTransition(() => onAnswer(answer));
  }

  return (
    <div className="grid gap-6">
      <AccessPicker
        options={accessOptions(request.access)}
        value={access}
        onChange={setAccess}
        disabled={isPending}
      />
      <p className="text-sm text-muted-foreground">
        {t.rich(
          isThisComputer(returnsTo) ? 'returnsToThisComputer' : 'returnsTo',
          {
            host: returnsTo,
            strong: (chunks) => (
              <strong className="font-semibold text-foreground">
                {chunks}
              </strong>
            ),
          },
        )}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          size="lg"
          disabled={isPending}
          onClick={() => {
            handleAnswer(null);
          }}
        >
          {t('cancel')}
        </Button>
        <Button
          size="lg"
          disabled={isPending}
          onClick={() => {
            handleAnswer(access);
          }}
        >
          {t('connect')}
        </Button>
      </div>
    </div>
  );
}
