export const runtime = 'edge';

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Inter, Noto_Sans_Georgian } from 'next/font/google';
import "../globals.css";
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import Navbar from '@/components/Navbar';
import FloatingActions from '@/components/FloatingActions';
import StickyCommBar from '@/components/StickyCommBar';
import GoogleAnalytics from '@/components/GoogleAnalytics';

const inter = Inter({ subsets: ['latin'], display: 'swap' });
const notoSansGeorgian = Noto_Sans_Georgian({ subsets: ['georgian'], display: 'swap' });

export const metadata = {
    metadataBase: new URL('https://mushebi.ge'),
    title: {
        template: '%s | Mushebi.ge',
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
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);

    if (!routing.locales.includes(locale as any)) {
        notFound();
    }

    const messages = await getMessages();

    return (
        <html lang={locale}>
            <head>
                <GoogleAnalytics />
            </head>
            <body className={locale === 'ka' ? notoSansGeorgian.className : inter.className}>
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Navbar />
                    {/* page-scroll-padding adds bottom space on mobile so StickyCommBar never covers last CTA */}
                    <div className="page-scroll-padding">
                        {children}
                    </div>
                    <FloatingActions />
                    <StickyCommBar />
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
