import { useTranslations } from 'next-intl';

import { FEATURES } from '../core/features';

export function FeatureList() {
  const t = useTranslations('landing');

  return (
    <section className="sr-only">
      <h2>{t('featuresHeading')}</h2>
      <ul>
        {FEATURES.map((feature) => (
          <li key={feature.id}>
            {t('featureStatus', {
              feature: t(`features.${feature.id}`),
              status: t(`status.${feature.status}`),
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
