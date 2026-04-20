export const runtime = 'edge';

import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Briefcase, CheckCircle2, DollarSign, Clock, Users, MessageCircle } from 'lucide-react';

type Props = { params: Promise<{ locale: string }> };

const WHATSAPP_NUMBER = '995599994875';

const vacancyKeywords: Record<string, string[]> = {
    ka: [
        'ვაკანსია მუშა', 'დღიური სამუშაო', 'დღიური 50 ლარიანი სამუშაო',
        'დღიური 70 ლარიანი სამუშაო', 'დღიური 100 ლარიანი სამუშაო',
        'დღევანდელი ვაკანსიები თბილისში', 'მუშა დღიურად',
        'ვაკანსია დღიური ანაზღაურებით', 'სამუშაო დღიური ანაზღაურებით',
        'გვესაჭიროება დღიური მუშა',
    ],
    ru: [
        'вакансия грузчика Тбилиси', 'работа грузчиком Тбилиси',
        'ежедневная оплата труда', 'работа на день Тбилиси',
        'вакансия рабочего', 'разнорабочий вакансия',
        'работа с ежедневной оплатой', 'требуется рабочий на день',
    ],
    en: [
        'laborer job Tbilisi', 'daily pay jobs Tbilisi',
        'mover job Georgia', 'handyman job Tbilisi',
    ],
};

export async function generateMetadata({ params }: Props) {
    const { locale } = await params;

    const titles: Record<string, string> = {
        ka: 'მუშის ვაკანსია თბილისში — დღიური 50-100₾ | Mushebi.ge',
        ru: 'Вакансия грузчика в Тбилиси | Ежедневная оплата 50-100₾ | Mushebi.ge',
        en: 'Laborer Jobs in Tbilisi — Daily Pay 50-100 GEL | Mushebi.ge',
    };

    const descriptions: Record<string, string> = {
        ka: 'ვაკანსია მუშა თბილისში. დღიური 50-100₾ ანაზღაურება. მტვირთავი, დამხმარე მუშა, სატვირთო მძღოლი. სწრაფი დასაქმება — გამოგვიგზავნეთ WhatsApp-ზე.',
        ru: 'Вакансия грузчика и разнорабочего в Тбилиси. Ежедневная оплата 50-100₾. Грузчик, подсобный рабочий, водитель. Быстрое трудоустройство — пишите в WhatsApp.',
        en: 'Mover and laborer jobs in Tbilisi. Daily pay 50-100 GEL. Porter, handyman, cargo driver. Fast hiring — message us on WhatsApp.',
    };

    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'JobPosting',
                title: locale === 'ru' ? 'Грузчик / разнорабочий' : locale === 'ka' ? 'მტვირთავი / მუშა' : 'Mover / Laborer',
                description: descriptions[locale] || descriptions.ka,
                hiringOrganization: {
                    '@type': 'Organization',
                    name: 'Mushebi.ge',
                    sameAs: 'https://mushebi.ge',
                },
                jobLocation: {
                    '@type': 'Place',
                    address: {
                        '@type': 'PostalAddress',
                        addressLocality: 'Tbilisi',
                        addressCountry: 'GE',
                    },
                },
                baseSalary: {
                    '@type': 'MonetaryAmount',
                    currency: 'GEL',
                    value: { '@type': 'QuantitativeValue', minValue: 50, maxValue: 120, unitText: 'DAY' },
                },
                employmentType: 'TEMPORARY',
                datePosted: new Date().toISOString().split('T')[0],
            },
        ],
    };

    return {
        title: titles[locale] || titles.ka,
        description: descriptions[locale] || descriptions.ka,
        keywords: vacancyKeywords[locale] || vacancyKeywords.ka,
        alternates: {
            canonical: `https://mushebi.ge/${locale}/vacancies`,
            languages: {
                'ka': 'https://mushebi.ge/ka/vacancies',
                'ru': 'https://mushebi.ge/ru/vacancies',
                'en': 'https://mushebi.ge/en/vacancies',
            },
        },
        other: { 'script:ld+json': JSON.stringify(jsonLd) },
    };
}

export default async function VacanciesPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations('VacanciesPage');

    const waMessage = encodeURIComponent(
        locale === 'ru'
            ? 'Здравствуйте! Хочу узнать про вакансию грузчика.'
            : locale === 'ka'
                ? 'გამარჯობა! ვაკანსიაზე ვარ დაინტერესებული.'
                : 'Hello! I am interested in a laborer vacancy.'
    );
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMessage}`;

    const jobs = [
        { icon: Users, titleKey: 'job_1_title', payKey: 'job_1_pay', descKey: 'job_1_desc', color: 'emerald' },
        { icon: Briefcase, titleKey: 'job_2_title', payKey: 'job_2_pay', descKey: 'job_2_desc', color: 'blue' },
        { icon: Clock, titleKey: 'job_3_title', payKey: 'job_3_pay', descKey: 'job_3_desc', color: 'purple' },
    ] as const;

    const requirements = ['req_1', 'req_2', 'req_3', 'req_4'] as const;
    const benefits = ['ben_1', 'ben_2', 'ben_3', 'ben_4'] as const;

    return (
        <main className="min-h-screen bg-gray-50">
            {/* Hero */}
            <section className="bg-white border-b border-gray-100 py-16 px-4">
                <div className="max-w-3xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full text-sm font-semibold mb-6">
                        <Briefcase size={16} />
                        {locale === 'ru' ? 'Открытые вакансии' : locale === 'ka' ? 'ვაკანსიები' : 'Open Positions'}
                    </div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 leading-tight">
                        {t('title')}
                    </h1>
                    <p className="text-lg text-gray-500 mb-8 max-w-xl mx-auto">
                        {t('subtitle')}
                    </p>
                    <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-3 bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-100"
                    >
                        <MessageCircle size={22} />
                        {t('apply_whatsapp')}
                    </a>
                </div>
            </section>

            {/* Job Cards */}
            <section className="max-w-4xl mx-auto px-4 py-12">
                <div className="grid md:grid-cols-3 gap-6">
                    {jobs.map(({ icon: Icon, titleKey, payKey, descKey, color }) => (
                        <div key={titleKey} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                            <div className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4 ${
                                color === 'emerald' ? 'bg-emerald-100 text-emerald-600'
                                : color === 'blue' ? 'bg-blue-100 text-blue-600'
                                : 'bg-purple-100 text-purple-600'
                            }`}>
                                <Icon size={24} />
                            </div>
                            <h2 className="text-lg font-bold text-gray-900 mb-1">{t(titleKey)}</h2>
                            <div className="flex items-center gap-1 text-emerald-600 font-bold text-xl mb-3">
                                <DollarSign size={18} />
                                {t(payKey)}
                            </div>
                            <p className="text-gray-500 text-sm leading-relaxed">{t(descKey)}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Requirements + Benefits */}
            <section className="max-w-4xl mx-auto px-4 pb-12">
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">{t('requirements_title')}</h3>
                        <ul className="space-y-3">
                            {requirements.map(key => (
                                <li key={key} className="flex items-center gap-3 text-gray-700">
                                    <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                                    {t(key)}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="bg-emerald-50 rounded-3xl p-6 border border-emerald-100">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">{t('benefits_title')}</h3>
                        <ul className="space-y-3">
                            {benefits.map(key => (
                                <li key={key} className="flex items-center gap-3 text-gray-700">
                                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                                    {t(key)}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* CTA bottom */}
            <section className="bg-emerald-600 py-12 px-4 text-center">
                <h2 className="text-2xl font-extrabold text-white mb-2">{t('cta_title')}</h2>
                <p className="text-emerald-100 mb-6 max-w-md mx-auto">{t('cta_desc')}</p>
                <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 bg-white text-emerald-700 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-emerald-50 transition-colors"
                >
                    <MessageCircle size={22} />
                    WhatsApp
                </a>
            </section>
        </main>
    );
}
