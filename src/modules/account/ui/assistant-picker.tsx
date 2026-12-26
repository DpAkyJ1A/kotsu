'use client';

import { useTranslations } from 'next-intl';

import { SegmentedControl, SegmentedControlItem } from '@/ui/segmented-control';

import {
  ASSISTANT_NAMES,
  type AssistantId,
  chosenAmong,
} from '../core/mcp-setup';
import { AssistantLogo } from './assistant-logo';

type AssistantPickerProps<Id extends AssistantId> = {
  ids: readonly [Id, ...Id[]];
  chosen: Id;
  onChoose: (id: Id) => void;
};

export function AssistantPicker<Id extends AssistantId>({
  ids,
  chosen,
  onChoose,
}: AssistantPickerProps<Id>) {
  const t = useTranslations('settings.assistants');

  return (
    <SegmentedControl
      aria-label={t('assistant')}
      orientation="horizontal"
      value={chosen}
      onValueChange={(value) => {
        onChoose(chosenAmong(ids, value));
      }}
      className="flex w-fit max-w-full rounded-lg"
    >
      {ids.map((id) => (
        <SegmentedControlItem
          key={id}
          value={id}
          className="group h-8 min-w-0 gap-0 px-2"
        >
          <AssistantLogo id={id} className="size-4 shrink-0" />
          <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-out group-aria-checked:grid-cols-[1fr] motion-reduce:transition-none">
            <span className="overflow-hidden whitespace-nowrap opacity-0 transition-opacity duration-300 group-aria-checked:opacity-100 motion-reduce:transition-none">
              <span className="pl-1.5">{ASSISTANT_NAMES[id]}</span>
            </span>
          </span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
