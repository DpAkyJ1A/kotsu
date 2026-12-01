'use client';

import { useTranslations } from 'next-intl';
import { type SubmitEvent, useId, useState } from 'react';

import { Button } from '@/ui/button';
import { RadioCard, RadioCards } from '@/ui/radio-cards';

import { TEMPLATE_IDS, type TemplateId } from '../core/template';
import type { TemplatePreviews } from '../core/template-preview';
import { useCompleteOnboarding } from '../hooks/use-complete-onboarding';
import { TemplatePreview } from './template-preview';

type TemplatePickerProps = { previews: TemplatePreviews };

export function TemplatePicker({ previews }: TemplatePickerProps) {
  const t = useTranslations();
  const [picked, setPicked] = useState<TemplateId | null>(null);
  const descriptionId = useId();
  const { complete, failure, isPending } = useCompleteOnboarding();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (picked) complete(picked);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8">
      <RadioCards
        aria-label={t('onboarding.title')}
        value={picked ?? ''}
        onValueChange={(value) => {
          setPicked(TEMPLATE_IDS.find((id) => id === value) ?? null);
        }}
        disabled={isPending}
        className="grid-flow-row grid-cols-2 gap-x-4 gap-y-6 **:data-[slot=radio-card-picture]:aspect-auto **:data-[slot=radio-card-picture]:h-36 md:grid-cols-4"
      >
        {TEMPLATE_IDS.map((id) => (
          <RadioCard
            key={id}
            value={id}
            aria-describedby={`${descriptionId}-${id}`}
            picture={
              <TemplatePreview
                id={`${descriptionId}-${id}`}
                preview={previews[id]}
              />
            }
          >
            {t(`onboarding.templates.${id}`)}
          </RadioCard>
        ))}
      </RadioCards>
      {failure && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${failure}`)}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={!picked || isPending}
        className="justify-self-end max-md:justify-self-stretch"
      >
        {t('onboarding.continue')}
      </Button>
    </form>
  );
}
