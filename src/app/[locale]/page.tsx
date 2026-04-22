export const runtime = 'edge';

import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import servicesData from '@/data/services';
import citiesData from '@/data/cities';
import districtsData from '@/data/districts';
import Footer from '@/components/Footer';
import CargoCalculator from '@/components/CargoCalculator';
import * as Icons from 'lucide-react';


// Helper to get colors for categories (Old Site Style)
const getCategoryColor = (slug: string) => {
    switch (slug) {
        case 'cleaning':
            return {
                bg: 'bg-orange-50',
                text: 'text-orange-600',
                iconBg: 'bg-orange-100',
                border: 'border-orange-100',
                hoverBorder: 'hover:border-orange-300',
                dot: 'group-hover:bg-orange-400'
            };
        case 'repair':
            return {
                bg: 'bg-blue-50',
                text: 'text-blue-600',
                iconBg: 'bg-blue-100',
                border: 'border-blue-100',
                hoverBorder: 'hover:border-blue-300',
                dot: 'group-hover:bg-blue-400'
            };
        case 'transport':
            return {
                bg: 'bg-purple-50',
                text: 'text-purple-600',
                iconBg: 'bg-purple-100',
                border: 'border-purple-100',
                hoverBorder: 'hover:border-purple-300',
                dot: 'group-hover:bg-purple-400'
            };
        default:
            return {
                bg: 'bg-gray-50',
                text: 'text-gray-600',
                iconBg: 'bg-gray-100',
                border: 'border-gray-100',
                hoverBorder: 'hover:border-gray-300',
                dot: 'group-hover:bg-gray-400'
            };
    }
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const meta: Record<string, { title: string; description: string }> = {
        ka: {
            title: 'მუშები დღიურად თბილისში | გადაბარგება და სატვირთო | Mushebi.ge',
            description: 'მუშები დღიურად და გადაბარგება თბილისში — Mushebi.ge. დღიური მუშა 20₾-დან, ბინის გადაბარგება 100₾-დან. 45 წუთში ჩამოსვლა, 24/7 სერვისი.',
        },
        ru: {
            title: 'Грузчики в Тбилиси | от 20 ₾/час | Выезд за 45 мин — Mushebi.ge',
            description: 'Закажите грузчиков в Тбилиси прямо сейчас — от 20 ₾/час, платите только за время работы. Квартирный переезд от 100₾, вывоз мусора, разнорабочие. Приедем за 45 минут, 24/7. Заказ в WhatsApp за 2 минуты!',
        },
        en: {
            title: 'Moving Company in Tbilisi | Expert Movers & Cargo Taxi from 20 GEL — Mushebi.ge',
            description: 'Book Tbilisi\'s top-rated moving company online. Apartment & office moves, cargo taxi, piano specialists, hourly workers. Fixed prices from 20 GEL, 45-min arrival, available 24/7. Get a quote in seconds!',
        },
    };

    const { title, description } = meta[locale] || meta.ka;
    const canonicalUrl = `https://mushebi.ge/${locale}`;

    return {
        title,
        description,
        alternates: {
            canonical: canonicalUrl,
            languages: {
                'ka': 'https://mushebi.ge/ka',
                'ru': 'https://mushebi.ge/ru',
                'en': 'https://mushebi.ge/en',
                'x-default': 'https://mushebi.ge/ka',
            },
        },
        openGraph: {
            title: `${title} | Mushebi.ge`,
            description,
            url: canonicalUrl,
            siteName: 'Mushebi.ge',
            locale: locale === 'ka' ? 'ka_GE' : locale === 'ru' ? 'ru_RU' : 'en_US',
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image' as const,
            title: `${title} | Mushebi.ge`,
            description,
        },
    };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'HomePage' });

    return (
        <main className="min-h-screen bg-[#FAFAFA]">
            {/* Hero Section - Clean & Centered (No Search) */}
            <section className="relative py-24 px-4 overflow-hidden bg-white">
                <div className="absolute inset-0 bg-gradient-to-b from-blue-50/50 to-transparent pointer-events-none"></div>
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-purple-100/30 blur-3xl rounded-full -mt-20 -z-10"></div>

                <div className="container mx-auto max-w-4xl relative z-10 text-center space-y-6">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-bold border border-emerald-100 mb-4 shadow-sm shadow-emerald-50/50">
                        <Icons.Sparkles size={14} className="text-emerald-500" />
                        <span>{t('best_services_in', { city: citiesData[0].name[locale as 'ka' | 'en' | 'ru'] })}</span>
                    </div>

                    <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight leading-[1.15] max-w-4xl mx-auto">
                        {t('title')}
                    </h1>
                    <p className="text-xl md:text-2xl text-slate-500 max-w-2xl mx-auto font-medium leading-relaxed">
                        {t('subtitle')}
                    </p>

                    <div className="flex justify-center pt-8">
                        <Link
                            href="#categories"
                            className="bg-gradient-to-r from-emerald-600 to-teal-500 text-white px-10 py-4 rounded-2xl font-bold transition-all hover:scale-105 shadow-xl shadow-emerald-200 hover:shadow-2xl hover:shadow-emerald-300 relative overflow-hidden group"
                        >
                            <span className="relative z-10 text-lg">{t('cta')}</span>
                            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
                        </Link>
                    </div>

                    <div className="flex justify-center gap-8 pt-8 text-sm font-bold text-slate-500 uppercase tracking-wider">
                        <span className="flex items-center gap-2"><Icons.ShieldCheck size={16} aria-hidden="true" /> {t('verified_masters')}</span>
                        <span className="flex items-center gap-2"><Icons.Zap size={16} aria-hidden="true" /> {t('fast_booking')}</span>
                    </div>
                </div>
            </section>

            {/* Cargo Calculator - Yandex Style */}
            <section className="container mx-auto max-w-6xl px-4 md:-mt-16 mb-16 relative z-20">
                <CargoCalculator />
            </section>

            {/* Categories Grid - Colorful Style */}
            <section id="categories" className="container mx-auto max-w-7xl py-16 px-4">
                <h2 className="text-3xl font-black text-slate-900 mb-12 text-center flex items-center justify-center gap-3">
                    {t('popular_categories')}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {servicesData.map((category) => {
                        const IconComponent = (Icons as any)[category.icon] || Icons.Wrench;
                        const colors = getCategoryColor(category.slug);

                        return (
                            <div key={category.slug} className={`bg-white rounded-[2.5rem] p-8 shadow-premium border border-slate-100 transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 group ${colors.hoverBorder}`}>
                                <div className={`w-16 h-16 ${colors.iconBg} ${colors.text} rounded-3xl flex items-center justify-center mb-8 transition-transform group-hover:scale-110 shadow-sm`}>
                                    <IconComponent size={32} strokeWidth={2.5} />
                                </div>
                                <h3 className="text-3xl font-black text-slate-900 mb-6">
                                    {category.name[locale as 'ka' | 'en' | 'ru']}
                                </h3>
                                <ul className="space-y-4">
                                    {category.services.map(service => (
                                        <li key={service.slug}>
                                            <Link
                                                href={`/${category.slug}/${service.slug}/${citiesData[0].slug}`}
                                                className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 transition-colors group/link"
                                            >
                                                <span className="text-slate-600 font-bold text-lg group-hover/link:text-slate-900 transition-colors">
                                                    {service.name[locale as 'ka' | 'en' | 'ru']}
                                                </span>
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover/link:opacity-100 transition-all -translate-x-2 group-hover/link:translate-x-0 ${colors.bg}`}>
                                                    <Icons.ArrowRight size={16} className={colors.text} />
                                                </div>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Features / Why Us - Redesigned */}
            <section className="bg-white py-24 border-t border-slate-50">
                <div className="container mx-auto max-w-6xl px-4">
                    <div className="bg-slate-900 rounded-[3rem] p-12 md:p-20 text-white relative overflow-hidden shadow-2xl">
                        {/* Decorative blobbies */}
                        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600 rounded-full blur-[100px] opacity-40 -mr-20 -mt-20"></div>
                        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-600 rounded-full blur-[100px] opacity-40 -ml-20 -mb-20"></div>

                        <div className="relative z-10 grid md:grid-cols-3 gap-12 text-center">
                            <div className="space-y-6">
                                <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-inner">
                                    <Icons.CheckCircle size={40} className="text-green-400" />
                                </div>
                                <h2 className="text-xl font-bold">{t('benefit_guarantee_title')}</h2>
                                <p className="text-slate-300 font-medium text-lg leading-relaxed">{t('benefit_guarantee_desc')}</p>
                            </div>
                            <div className="space-y-6">
                                <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-inner">
                                    <Icons.Clock size={40} className="text-blue-400" />
                                </div>
                                <h2 className="text-2xl font-black">{t('benefit_fast_title')}</h2>
                                <p className="text-slate-300 font-medium text-lg leading-relaxed">{t('benefit_fast_desc')}</p>
                            </div>
                            <div className="space-y-6">
                                <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-inner">
                                    <Icons.ShieldCheck size={40} className="text-purple-400" />
                                </div>
                                <h2 className="text-xl font-bold">{t('benefit_pricing_title')}</h2>
                                <p className="text-slate-300 font-medium text-lg leading-relaxed">{t('benefit_pricing_desc')}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* GEO / Anti-Aggregator Trust Signal */}
            <section className="py-24 bg-white border-t border-slate-100">
                <div className="container mx-auto max-w-6xl px-4">
                    <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 rounded-[3rem] p-12 md:p-20 relative overflow-hidden shadow-2xl">
                        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] -mr-40 -mt-40 pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-teal-400/10 rounded-full blur-[120px] -ml-20 -mb-20 pointer-events-none" />

                        <div className="relative z-10 grid md:grid-cols-2 gap-16 items-center">
                            <div className="space-y-8">
                                <div className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-500/20 text-emerald-300 rounded-full text-sm font-black border border-emerald-500/30 backdrop-blur-sm">
                                    <Icons.ShieldCheck size={14} />
                                    {locale === 'ru' ? 'Прямой сервис' : locale === 'ka' ? 'პირდაპირი სერვისი' : 'Direct Service'}
                                </div>
                                <h2 className="text-4xl md:text-5xl font-black text-white leading-tight">
                                    {locale === 'ru'
                                        ? <>Мы не биржа объявлений — <span className="text-emerald-400">единый сервис</span> переездов</>
                                        : locale === 'ka'
                                            ? <>ჩვენ განცხადებების ბირჟა არ ვართ — <span className="text-emerald-400">ერთიანი სერვისი</span></>
                                            : <>Not a listing board — <span className="text-emerald-400">one professional service</span></>
                                    }
                                </h2>
                                <p className="text-emerald-100/80 text-lg font-medium leading-relaxed">
                                    {locale === 'ru'
                                        ? 'Mushebi.ge несёт полную ответственность за результат. Собственный парк техники, проверенные бригады и фиксированные цены без переплат — выезд за 45 минут 24/7.'
                                        : locale === 'ka'
                                            ? 'Mushebi.ge სრულად პასუხს აგებს შედეგზე. საკუთარი ავტოპარკი, შემოწმებული ბრიგადები და ფიქსირებული ფასები — 45 წუთში ჩამოსვლა 24/7.'
                                            : 'Mushebi.ge takes full accountability for your move. Our own fleet, vetted crews and fixed prices with no hidden fees — 45-minute arrival, available 24/7.'
                                    }
                                </p>
                            </div>

                            <div className="grid gap-5">
                                {[
                                    {
                                        icon: 'Truck',
                                        title: locale === 'ru' ? 'Собственный автопарк' : locale === 'ka' ? 'საკუთარი ავტოპარკი' : 'Own Fleet',
                                        desc: locale === 'ru'
                                            ? 'Минивэны, Газели и грузовики до 5 тонн — готовы к выезду прямо сейчас, без третьих лиц.'
                                            : locale === 'ka'
                                                ? 'მინივენები, გაზელები და 5 ტონამდე სატვირთოები — მზადაა გასვლისთვის ახლავე.'
                                                : 'Minivans, cargo vans & 5-ton trucks dispatched directly — no third-party drivers.',
                                    },
                                    {
                                        icon: 'BadgeCheck',
                                        title: locale === 'ru' ? 'Фиксированные цены' : locale === 'ka' ? 'ფიქსირებული ფასები' : 'Fixed Pricing',
                                        desc: locale === 'ru'
                                            ? 'Ставка согласуется ДО приезда бригады — никаких «по факту» и неожиданных доплат.'
                                            : locale === 'ka'
                                                ? 'ტარიფი შეთანხმდება ბრიგადის ჩამოსვლამდე — სიურპრიზები გამორიცხულია.'
                                                : 'Your rate is locked before the crew arrives — zero surprises or add-ons on site.',
                                    },
                                    {
                                        icon: 'ShieldCheck',
                                        title: locale === 'ru' ? 'Полная ответственность' : locale === 'ka' ? 'სრული პასუხისმგებლობა' : 'Full Accountability',
                                        desc: locale === 'ru'
                                            ? 'Мы не посредники. Наша бригада, наш контроль качества, наша гарантия результата.'
                                            : locale === 'ka'
                                                ? 'ჩვენ შუამავლები არ ვართ — ჩვენი ბრიგადა, ჩვენი კონტროლი, ჩვენი გარანტია.'
                                                : "We're not a marketplace. Our team, our oversight, our guarantee of results.",
                                    },
                                ].map(({ icon, title, desc }) => {
                                    const IconComponent = (Icons as any)[icon] || Icons.CheckCircle;
                                    return (
                                        <div key={title} className="flex gap-5 p-6 bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10 hover:bg-white/10 transition-colors">
                                            <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl flex items-center justify-center shrink-0">
                                                <IconComponent size={22} className="text-emerald-400" />
                                            </div>
                                            <div>
                                                <p className="font-black text-white text-lg mb-1">{title}</p>
                                                <p className="text-emerald-100/70 font-medium text-sm leading-relaxed">{desc}</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Districts Section (SEO) */}
            <section className="bg-slate-50 py-16 border-t border-slate-200">
                <div className="container mx-auto max-w-6xl px-4">
                    <h2 className="text-2xl font-black text-slate-900 mb-8 text-center">{t('districts_title')}</h2>
                    <div className="flex flex-wrap justify-center gap-3">
                        {districtsData.map((district) => (
                            <div key={district.slug} className="px-4 py-2 bg-white rounded-xl border border-slate-200 text-slate-600 font-bold text-sm shadow-sm hover:border-emerald-400 hover:text-emerald-700 transition cursor-default">
                                {district.name[locale as 'ka' | 'en' | 'ru']}
                            </div>
                        ))}
                    </div>
                    <p className="text-center text-slate-500 text-sm mt-8 max-w-2xl mx-auto font-medium">
                        {t('districts_desc')}
                    </p>
                </div>
            </section>

            <Footer />

            {/* Organization Structured Data with AggregateRating */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "LocalBusiness",
                        "name": "Mushebi.ge",
                        "image": "https://mushebi.ge/logo.png",
                        "url": `https://mushebi.ge/${locale}`,
                        "telephone": "+995599994875",
                        "email": "info@mushebi.ge",
                        "address": {
                            "@type": "PostalAddress",
                            "addressLocality": "Tbilisi",
                            "addressRegion": "Tbilisi",
                            "addressCountry": "GE"
                        },
                        "geo": {
                            "@type": "GeoCoordinates",
                            "latitude": 41.7151,
                            "longitude": 44.8271
                        },
                        "openingHoursSpecification": {
                            "@type": "OpeningHoursSpecification",
                            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                            "opens": "00:00",
                            "closes": "23:59"
                        },
                        "areaServed": [
                            { "@type": "City", "name": "Tbilisi" },
                            { "@type": "City", "name": "Batumi" },
                            { "@type": "City", "name": "Kutaisi" },
                            { "@type": "City", "name": "Rustavi" }
                        ],
                        "serviceType": [
                            "Moving Services",
                            "Cleaning Services",
                            "Handyman Services",
                            "Cargo Transportation",
                            "Furniture Assembly"
                        ],
                        "priceRange": "₾₾",
                        "aggregateRating": {
                            "@type": "AggregateRating",
                            "ratingValue": "4.9",
                            "reviewCount": "247",
                            "bestRating": "5",
                            "worstRating": "1"
                        },
                        "review": [
                            {
                                "@type": "Review",
                                "author": { "@type": "Person", "name": "Giorgi M." },
                                "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5" },
                                "reviewBody": locale === 'ru'
                                    ? "Отличная работа, приехали вовремя и всё сделали аккуратно. Рекомендую!"
                                    : locale === 'ka'
                                        ? "შესანიშნავი სამუშაო, დროულად ჩამოვიდნენ და ყველაფერი ფრთხილად შეასრულეს."
                                        : "Excellent work, arrived on time and did everything carefully. Highly recommend!"
                            },
                            {
                                "@type": "Review",
                                "author": { "@type": "Person", "name": "Natia K." },
                                "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5" },
                                "reviewBody": locale === 'ru'
                                    ? "Профессиональная команда, быстро и без повреждений. Цена справедливая."
                                    : locale === 'ka'
                                        ? "პროფესიონალური გუნდი, სწრაფად და დაზიანების გარეშე. ფასი სამართლიანია."
                                        : "Professional team, fast and without any damage. Fair price."
                            },
                            {
                                "@type": "Review",
                                "author": { "@type": "Person", "name": "Lasha B." },
                                "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5" },
                                "reviewBody": locale === 'ru'
                                    ? "Заказывал уже второй раз — снова доволен. Мастера знают своё дело."
                                    : locale === 'ka'
                                        ? "მეორედ შევუკვეთე — კვლავ კმაყოფილი ვარ. ოსტატები პროფესიონალები არიან."
                                        : "Second time ordering — satisfied again. The workers really know their craft."
                            }
                        ]
                    })
                }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "WebSite",
                        "name": "Mushebi.ge",
                        "url": "https://mushebi.ge",
                        "potentialAction": {
                            "@type": "SearchAction",
                            "target": {
                                "@type": "EntryPoint",
                                "urlTemplate": `https://mushebi.ge/${locale}/blog?q={search_term_string}`
                            },
                            "query-input": "required name=search_term_string"
                        }
                    })
                }}
            />
        </main>
    );
}
