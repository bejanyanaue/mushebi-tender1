export const runtime = 'edge';

import { setRequestLocale } from 'next-intl/server';
import LandingClient from './LandingClient';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;

    const meta: Record<string, { title: string; description: string }> = {
        ka: {
            title: 'ავეჯის გადაზიდვა თბილისში 20₾-დან | Mushebi.ge',
            description: 'გადაზიდვის სრული სერვისი თბილისში. მუშები გამოძახებით, ავეჯის დაშლა-აწყობა და სატვირთო ტაქსი.',
        },
        ru: {
            title: 'Перевозка мебели в Тбилиси от 20₾ | Mushebi.ge',
            description: 'Полный сервис переездов в Тбилиси. Грузчики на вызов, разборка-сборка мебели и грузовое такси.',
        },
        en: {
            title: 'Furniture Moving in Tbilisi from 20₾ | Mushebi.ge',
            description: 'Full moving service in Tbilisi. On-call movers, furniture assembly and cargo taxi.',
        },
    };

    const { title, description } = meta[locale] || meta.ka;
    const canonicalUrl = `https://mushebi.ge/${locale}/avejis_gadazidva`;

    return {
        title,
        description,
        robots: { index: false, follow: false },
        alternates: { canonical: canonicalUrl },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            siteName: 'Mushebi.ge',
            locale: locale === 'ka' ? 'ka_GE' : locale === 'ru' ? 'ru_RU' : 'en_US',
            type: 'website',
        },
    };
}

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);

    return <LandingClient locale={locale} />;
}
