export const runtime = 'edge';

import { getTranslations, setRequestLocale } from 'next-intl/server';
import CargoCalculator from '@/components/CargoCalculator';
import { Link } from '@/i18n/routing';
import { ArrowLeft, Truck, ShieldCheck, Clock } from 'lucide-react';

type Props = {
    params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'CargoCalculator' });

    return {
        title: `${t('title')} - Mushebi.ge`,
        description: t('subtitle'),
        alternates: {
            canonical: `https://mushebi.ge/${locale}/calculator`,
            languages: {
                ka: 'https://mushebi.ge/ka/calculator',
                ru: 'https://mushebi.ge/ru/calculator',
                en: 'https://mushebi.ge/en/calculator',
                'x-default': 'https://mushebi.ge/ka/calculator',
            },
        },
    };
}

export default async function CargoCalcPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'CargoCalculator' });

    return (
        <main className="min-h-screen bg-[#FDFDFD] pb-24">
            {/* Header / Navigation */}
            <nav className="container mx-auto px-4 py-8 max-w-6xl">
                <Link href="/" className="text-slate-500 hover:text-emerald-700 flex items-center gap-2 text-sm font-bold transition-all hover:-translate-x-1 inline-flex">
                    <ArrowLeft size={16} /> {t('back_to_home')}
                </Link>
            </nav>

            <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex flex-col items-center text-center mb-16 space-y-4">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-xs font-black border border-emerald-100 uppercase tracking-widest">
                        <Truck size={14} /> {t('logistics_tool')}
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight">
                        {t('title')}
                    </h1>
                    <p className="max-w-2xl text-slate-500 text-lg font-medium leading-relaxed">
                        {t('subtitle_full')}
                    </p>
                </div>

                <div className="max-w-5xl mx-auto">
                    <CargoCalculator />
                </div>

                {/* Additional Trust Blocks for Standalone Page */}
                <div className="grid md:grid-cols-3 gap-8 mt-24">
                    <div className="flex flex-col items-center text-center p-8 bg-white rounded-3xl border border-slate-100 shadow-sm">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                            <ShieldCheck size={24} />
                        </div>
                        <h3 className="font-black text-xl text-slate-900 mb-3">{t('trust_1_title')}</h3>
                        <p className="text-slate-500 text-sm font-medium">{t('trust_1_desc')}</p>
                    </div>
                    <div className="flex flex-col items-center text-center p-8 bg-white rounded-3xl border border-slate-100 shadow-sm">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                            <Clock size={24} />
                        </div>
                        <h3 className="font-black text-xl text-slate-900 mb-3">{t('trust_2_title')}</h3>
                        <p className="text-slate-500 text-sm font-medium">{t('trust_2_desc')}</p>
                    </div>
                    <div className="flex flex-col items-center text-center p-8 bg-white rounded-3xl border border-slate-100 shadow-sm">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                            <Truck size={24} />
                        </div>
                        <h3 className="font-black text-xl text-slate-900 mb-3">{t('trust_3_title')}</h3>
                        <p className="text-slate-500 text-sm font-medium">{t('trust_3_desc')}</p>
                    </div>
                </div>
            </div>
        </main>
    );
}
