import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { SettingsAvatarLink } from '@/modules/account';
import { loadAccount } from '@/modules/account/loaders';
import { PageHeader } from '@/ui/page-header';
import { WorkInProgress } from '@/ui/work-in-progress';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('calendar') };
}

export default async function CalendarPage() {
  const [t, tWip, account] = await Promise.all([
    getTranslations('nav'),
    getTranslations('workInProgress.calendar'),
    loadAccount(),
  ]);

  return (
    <>
      <PageHeader>
        <h1 className="text-2xl font-bold tracking-tight">{t('calendar')}</h1>
        <SettingsAvatarLink account={account} className="ml-auto md:hidden" />
      </PageHeader>
      <WorkInProgress
        title={tWip('title')}
        description={tWip('description')}
        plans={[
          tWip('plans.views'),
          tWip('plans.habits'),
          tWip('plans.minimum'),
          tWip('plans.heatmap'),
        ]}
      />
    </>
  );
}
