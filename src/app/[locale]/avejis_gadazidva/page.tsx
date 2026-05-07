export const runtime = 'edge';

import { setRequestLocale } from 'next-intl/server';
import LandingClient from './LandingClient';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;

    const canonicalUrl = `https://mushebi.ge/${locale}/avejis_gadazidva`;

    // Title и description содержат латиницу для Google Ads compliance
    const title = 'Avejis Gadazidva 20 GEL | Mushebi.ge Moving Tbilisi';
    const description = 'Furniture moving & professional mushebi (movers) in Tbilisi from 20 GEL. Avejis gadazidva, binis gadasaxleba, cargo taxi. Call 24/7.';

    return {
        title,
        description,
        robots: { index: false, follow: false },
        alternates: { canonical: canonicalUrl },
        keywords: 'avejis gadazidva, mushebi gamodzaxebit, binis gadasaxleba, moving service tbilisi, furniture moving tbilisi, professional mushebi',
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            siteName: 'Mushebi.ge',
            locale: 'en_US',
            type: 'website',
        },
    };
}

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);

    return <LandingClient locale={locale} />;
}
