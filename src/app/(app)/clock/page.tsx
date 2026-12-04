import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { PageHeader } from '@/ui/page-header';
import { WorkInProgress } from '@/ui/work-in-progress';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('clock') };
}

export default async function ClockPage() {
  const [t, tWip] = await Promise.all([
    getTranslations('nav'),
    getTranslations('workInProgress.clock'),
  ]);

  return (
    <>
      <PageHeader>
        <h1 className="text-2xl font-bold tracking-tight">{t('clock')}</h1>
      </PageHeader>
      <WorkInProgress
        title={tWip('title')}
        description={tWip('description')}
        plans={[
          tWip('plans.timer'),
          tWip('plans.stopwatch'),
          tWip('plans.fullScreen'),
          tWip('plans.fromEvent'),
        ]}
      />
    </>
  );
}
