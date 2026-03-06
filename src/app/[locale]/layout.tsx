import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Inter, Noto_Sans_Georgian } from 'next/font/google';
import "../globals.css";
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import Navbar from '@/components/Navbar';
import FloatingActions from '@/components/FloatingActions';

const inter = Inter({ subsets: ['latin'] });
const notoSansGeorgian = Noto_Sans_Georgian({ subsets: ['georgian'] });

export const metadata = {
    metadataBase: new URL('https://mushebi.ge'),
    title: {
        default: 'Mushebi.ge - Professional Services in Georgia',
        template: '%s | Mushebi.ge'
    },
    description: 'Find trusted masters for cleaning, repair, and transport in Tbilisi and other cities.',
    openGraph: {
        title: 'Mushebi.ge - Professional Services',
        description: 'Cleaning, Repair, Transport. Fixed Prices & Quality Guarantee.',
        url: 'https://mushebi.ge',
        siteName: 'Mushebi.ge',
        locale: 'ka_GE',
        type: 'website',
    },
    alternates: {
        canonical: 'https://mushebi.ge',
        languages: {
            'ka': 'https://mushebi.ge/ka',
            'ru': 'https://mushebi.ge/ru',
            'en': 'https://mushebi.ge/en',
        },
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Mushebi.ge',
        description: 'Professional Services in Georgia',
    },
    robots: {
        index: true,
        follow: true,
    },
    verification: {
        google: 'y4uIkcfBwqVydXAclQheRcJOBJkWQN1nruktA8JuSYQ',
    }
};

export default async function LocaleLayout({
    children,
    params
}: {
    children: React.ReactNode;
    params: { locale: string };
}) {
    const { locale } = params;
    setRequestLocale(locale);

    if (!routing.locales.includes(locale as any)) {
        notFound();
    }

    const messages = await getMessages();

    return (
        <html lang={locale}>
            <body className={locale === 'ka' ? notoSansGeorgian.className : inter.className}>
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Navbar />
                    {children}
                    <FloatingActions />
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
