import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import TenderCreateClient from './TenderCreateClient';

export async function generateMetadata(): Promise<Metadata> {
  return {
    robots: { index: false, follow: false },
  };
}

export default async function TenderCreatePage() {
  const t = await getTranslations('TenderCreate');
  return (
    <TenderCreateClient
      t={{
        title: t('title'),
        subtitle: t('subtitle'),
        description_label: t('description_label'),
        description_placeholder: t('description_placeholder'),
        phone_label: t('phone_label'),
        media_hint: t('media_hint'),
        submit: t('submit'),
        submitting: t('submitting'),
        success: t('success'),
        success_hint: t('success_hint'),
        copy_link: t('copy_link'),
        copied: t('copied'),
        open_order: t('open_order'),
        error_required: t('error_required'),
      }}
    />
  );
}
