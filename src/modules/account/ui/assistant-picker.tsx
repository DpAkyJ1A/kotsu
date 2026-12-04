'use client';

import { useTranslations } from 'next-intl';

import { SegmentedControl, SegmentedControlItem } from '@/ui/segmented-control';

import {
  ASSISTANT_IDS,
  ASSISTANT_SETUPS,
  type AssistantId,
  assistantIdOf,
} from '../core/mcp-setup';
import { AssistantLogo } from './assistant-logo';

type AssistantPickerProps = {
  chosen: AssistantId;
  onChoose: (id: AssistantId) => void;
};

export function AssistantPicker({ chosen, onChoose }: AssistantPickerProps) {
  const t = useTranslations('settings.assistants');

  return (
    <SegmentedControl
      aria-label={t('assistant')}
      orientation="horizontal"
      value={chosen}
      onValueChange={(value) => {
        onChoose(assistantIdOf(value));
      }}
      className="flex w-fit max-w-full rounded-lg"
    >
      {ASSISTANT_IDS.map((id) => (
        <SegmentedControlItem
          key={id}
          value={id}
          className="group h-8 min-w-0 gap-0 px-2"
        >
          <AssistantLogo id={id} className="size-4 shrink-0" />
          <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-out group-aria-checked:grid-cols-[1fr] motion-reduce:transition-none">
            <span className="overflow-hidden whitespace-nowrap opacity-0 transition-opacity duration-300 group-aria-checked:opacity-100 motion-reduce:transition-none">
              <span className="pl-1.5">{ASSISTANT_SETUPS[id].name}</span>
            </span>
          </span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
