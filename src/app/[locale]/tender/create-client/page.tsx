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
  return <TenderCreateClient t={{
    title: t('title'),
    subtitle: t('subtitle'),
    address_from: t('address_from'),
    address_to: t('address_to'),
    cargo: t('cargo'),
    workers: t('workers'),
    vehicles: t('vehicles'),
    datetime: t('datetime'),
    name: t('name'),
    phone: t('phone'),
    media: t('media'),
    media_hint: t('media_hint'),
    submit: t('submit'),
    submitting: t('submitting'),
    success: t('success'),
    success_hint: t('success_hint'),
    copy_link: t('copy_link'),
    copied: t('copied'),
    error_required: t('error_required'),
    placeholder_from: t('placeholder_from'),
    placeholder_to: t('placeholder_to'),
    placeholder_cargo: t('placeholder_cargo'),
  }} />;
}
