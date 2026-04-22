export const runtime = 'edge';

import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Image from 'next/image';
import servicesData from '@/data/services';
import citiesData from '@/data/cities';
import PriceTable from '@/components/ServicePage/PriceTable';
import ServicePageClient from '@/components/ServicePageClient';
import RelatedServicesBlock from '@/components/ServicePage/RelatedServicesBlock';
import { Link } from '@/i18n/routing';
import * as Icons from 'lucide-react';
import { ShieldCheck, Star, MapPin, ArrowLeft, Clock, CheckCircle2 } from 'lucide-react';

type Props = {
    params: Promise<{ locale: string; slug: string[] }>;
};

export async function generateMetadata({ params }: Props) {
    const { locale, slug } = await params;

    if (!slug || (slug.length !== 3 && slug.length !== 2)) {
        return { title: `Mushebi.ge - Services` };
    }

    let [categorySlug, serviceSlug, citySlug] = slug.length === 3 ? slug : [...slug, 'tbilisi'];

    // Legacy or synonym mapping
    if (categorySlug === 'services') categorySlug = 'transport'; // Default category
    if (serviceSlug === 'hourly-movers') serviceSlug = 'daily-workers';

    const category = servicesData.find(c => c.slug === categorySlug);
    const service = category?.services.find(s => s.slug === serviceSlug);
    const city = citiesData.find(c => c.slug === citySlug);

    if (!category || !service || !city) {
        return { title: 'Not Found - Mushebi.ge' };
    }

    const serviceName = service.name[locale as 'ka' | 'en' | 'ru'];
    const cityName = city.name[locale as 'ka' | 'en' | 'ru'];

    const connector = locale === 'ru' ? ' в ' : locale === 'ka' ? ' — ' : ' in ';
    const keywords = service.seoKeywords ? service.seoKeywords[locale as 'ka' | 'en' | 'ru'] : [];

    // CTR-optimised titles — match exact GSC query intents
    const enTitleSuffix = serviceSlug === 'moving-service' || serviceSlug === 'office-moving'
        ? `Moving Company in ${cityName} | Expert Movers & Cargo Taxi from ${service.price_range?.low} GEL — Mushebi`
        : serviceSlug === 'piano-moving'
            ? `Piano Moving Company in ${cityName} | Near You | from ${service.price_range?.low} GEL`
            : serviceSlug === 'garbage-removal'
                ? `Junk & Removal Company in ${cityName} | Debris Hauling from ${service.price_range?.low} GEL`
                : serviceSlug === 'furniture-assembly'
                    ? `Furniture Assembly & Installation in ${cityName} | from ${service.price_range?.low} GEL`
                    : serviceSlug === 'daily-workers'
                        ? `Hourly Movers & Laborers in ${cityName} | from ${service.price_range?.low} GEL/hr — 45-Min Arrival`
                        : `${serviceName} in ${cityName}: Reliable Team | from ${service.price_range?.low} GEL`;

    const ruTitleSuffix = serviceSlug === 'daily-workers'
        ? `Грузчики в ${cityName} | от ${service.price_range?.low} ₾/час | Выезд 45 мин — Mushebi.ge`
        : serviceSlug === 'piano-moving'
            ? `Перевозка пианино в ${cityName} | Такелаж от ${service.price_range?.low} ₾`
            : serviceSlug === 'garbage-removal'
                ? `Вывоз мусора в ${cityName}: грузчики от ${service.price_range?.low} ₾`
                : `${serviceName}${connector}${cityName}: надежные мастера | от ${service.price_range?.low} ₾`;

    const titleTemplate = locale === 'ru'
        ? ruTitleSuffix
        : locale === 'ka'
            ? `${serviceName} ${cityName}-ში: პროფესიონალი მუშები | ფასი ${service.price_range?.low} ₾-დან`
            : enTitleSuffix;

    const ruDescTemplate = serviceSlug === 'daily-workers'
        ? `Грузчики в ${cityName} от ${service.price_range?.low}₾/час — платите только за часы работы. Приедем за 45 мин, работаем 24/7. Переезды, подъём стройматериалов, разгрузка фур. Заказ в WhatsApp за 2 мин!`
        : serviceSlug === 'moving-service' || serviceSlug === 'office-moving'
            ? `Переезд в ${cityName} под ключ: разборка, упаковка, перевозка, сборка. Фиксированная цена от ${service.price_range?.low}₾ — без скрытых доплат. Выезд за 45 мин, 24/7. Рассчитайте стоимость в WhatsApp!`
            : `Ищете ${serviceName.toLowerCase()} в г. ${cityName}? Проверенные специалисты, выезд за 45 минут. Цена от ${service.price_range?.low} ₾. Работаем 24/7 по всему городу.`;

    const descTemplate = locale === 'ru'
        ? ruDescTemplate
        : locale === 'ka'
            ? `საჭიროა ${serviceName} ${cityName}-ში? პროფესიონალი მუშები, სწრაფი რეაგირება (45 წთ). ფასი ${service.price_range?.low} ₾-დან. 24/7 სერვისი.`
            : serviceSlug === 'moving-service' || serviceSlug === 'office-moving'
                ? `${cityName}'s top-rated moving company — movers arrive in 45 min, furniture wrapped & reassembled included. 4.9★ (247 reviews). Fixed price from ${service.price_range?.low} GEL, no hidden fees. Book 24/7!`
                : serviceSlug === 'piano-moving'
                    ? `Local piano moving company in ${cityName}. Specialized equipment, protective wrapping, any floor. Grand piano & upright. Fixed price ${service.price_range?.low}–${service.price_range?.high} GEL. Call now.`
                    : serviceSlug === 'cargo-taxi'
                        ? `Need to call a cargo taxi in ${cityName}? Available 24/7, fixed rates from ${service.price_range?.low} GEL. Minivans & box trucks. Book via WhatsApp in minutes.`
                        : serviceSlug === 'garbage-removal'
                            ? `Junk removal & removal company in ${cityName}. We haul construction debris, old furniture & rubbish from any floor. Fixed price from ${service.price_range?.low} GEL. 45-min arrival, 24/7.`
                            : serviceSlug === 'furniture-assembly'
                                ? `Furniture assembly & installation in ${cityName}. IKEA, wardrobes, beds, kitchens — fully equipped team arrives in 45 min. Fixed price from ${service.price_range?.low} GEL.`
                                : serviceSlug === 'daily-workers'
                                    ? `Need hourly movers or laborers in ${cityName}? Strong, reliable workers arrive in 45 min — pay only for hours worked. From ${service.price_range?.low} GEL/hr. Book via WhatsApp in minutes!`
                                    : `Looking for ${serviceName} in ${cityName}? Verified professional team, 45-min arrival. Fixed prices from ${service.price_range?.low} GEL. Available 24/7.`;

    const baseUrl = 'https://mushebi.ge';
    const currentPath = `/${locale}/${categorySlug}/${serviceSlug}/${citySlug}`;

    // Tbilisi district pages have near-identical content to the main Tbilisi page.
    // Consolidate crawl budget: set canonical → Tbilisi + noindex.
    const MAJOR_CITY_SLUGS = ['tbilisi', 'batumi', 'kutaisi', 'rustavi', 'zugdidi', 'poti'];
    if (!MAJOR_CITY_SLUGS.includes(citySlug)) {
        return {
            title: titleTemplate,
            description: descTemplate,
            robots: { index: false, follow: true },
            alternates: {
                canonical: `${baseUrl}/${locale}/${categorySlug}/${serviceSlug}/tbilisi`,
            },
        };
    }

    return {
        title: titleTemplate,
        description: descTemplate,
        keywords: keywords.join(', '),
        alternates: {
            canonical: `${baseUrl}${currentPath}`,
            languages: {
                'ka': `${baseUrl}/ka/${categorySlug}/${serviceSlug}/${citySlug}`,
                'en': `${baseUrl}/en/${categorySlug}/${serviceSlug}/${citySlug}`,
                'ru': `${baseUrl}/ru/${categorySlug}/${serviceSlug}/${citySlug}`,
                'x-default': `${baseUrl}/ka/${categorySlug}/${serviceSlug}/${citySlug}`,
            },
        },
        openGraph: {
            title: titleTemplate,
            description: descTemplate,
            url: `${baseUrl}${currentPath}`,
            siteName: 'Mushebi.ge',
            locale: locale === 'ka' ? 'ka_GE' : locale === 'ru' ? 'ru_RU' : 'en_US',
            type: 'website',
            images: [
                {
                    url: `${baseUrl}${(service as any).image || (category as any).image || '/logo.png'}`,
                    width: 1200,
                    height: 630,
                    alt: serviceName,
                }
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title: titleTemplate,
            description: descTemplate,
            images: [`${baseUrl}${(service as any).image || (category as any).image || '/logo.png'}`],
        }
    };
}


export default async function ServicePage({ params }: Props) {
    const { locale, slug } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'ServicePage' });

    if (!slug || (slug.length !== 3 && slug.length !== 2)) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-8">
                <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-xl text-center">
                    <h1 className="text-3xl font-bold mb-4">Select a specific service</h1>
                    <Link href="/" className="text-emerald-600 font-bold flex items-center justify-center gap-2 text-xl">
                        <ArrowLeft size={24} /> {t('back_to_home')}
                    </Link>
                </div>
            </div>
        );
    }

    let [categorySlug, serviceSlug, citySlug] = slug.length === 3 ? slug : [...slug, 'tbilisi'];

    // Legacy or synonym mapping
    if (categorySlug === 'services') categorySlug = 'transport';
    if (serviceSlug === 'hourly-movers') serviceSlug = 'daily-workers';

    const category = servicesData.find(c => c.slug === categorySlug);
    const service = category?.services.find(s => s.slug === serviceSlug);
    const city = citiesData.find(c => c.slug === citySlug);

    if (!category || !service || !city) notFound();

    const serviceName = service.name[locale as 'ka' | 'en' | 'ru'];
    const cityName = city.name[locale as 'ka' | 'en' | 'ru'];

    // Психологически заряженные H1 — lookup по locale:serviceSlug
    const h1Lookup: Record<string, { main: string; sub: string }> = {
        // EN — search intent matching
        'en:moving-service':        { main: 'Top-Rated Moving Company',          sub: `in ${cityName} — 247 Moves Done` },
        'en:office-moving':         { main: 'Top-Rated Moving Company',          sub: `in ${cityName} — Office Relocations` },
        'en:piano-moving':          { main: 'Piano Moving Specialists',          sub: `in ${cityName} — Straps & Blankets` },
        'en:garbage-removal':       { main: 'Junk & Debris Removal',             sub: `in ${cityName} — Same Day Pickup` },
        'en:furniture-assembly':    { main: 'Furniture Assembly & Installation', sub: `in ${cityName} — IKEA & All Brands` },
        'en:daily-workers':         { main: 'Hourly Movers & Labor',             sub: `in ${cityName} — Pay by the Hour` },
        'en:cargo-taxi':            { main: 'Cargo Taxi & Delivery',             sub: `in ${cityName} — 24/7 Fixed Rates` },
        'en:fridge-carry':          { main: 'Appliance Moving',                  sub: `in ${cityName} — Any Floor, Any Weight` },
        'en:after-repair-cleaning': { main: 'Post-Renovation Cleaning',          sub: `in ${cityName} — Move-In Ready` },
        'en:apartment-cleaning':    { main: 'Home Cleaning Service',             sub: `in ${cityName} — Fully Equipped Team` },
        'en:office-cleaning':       { main: 'Office Cleaning Service',           sub: `in ${cityName} — Recurring & One-Off` },
        'en:plumber':               { main: 'Emergency Plumber',                 sub: `in ${cityName} — 45-Min Arrival` },
        'en:electrician':           { main: 'Licensed Electrician',              sub: `in ${cityName} — Fast Response` },
        'en:air-conditioner':       { main: 'AC Installation & Repair',          sub: `in ${cityName} — All Brands` },
        // KA — точные вхождения по основным ключам
        'ka:furniture-moving':      { main: 'ავეჯის გადაზიდვა მუშებით',          sub: `— ${cityName} | 30 ლარიდან` },
        'ka:moving-service':        { main: 'ბინის გადაბარგება',                  sub: `— ${cityName} | 100 ₾-დან` },
        'ka:cargo-taxi':            { main: 'სატვირთო ტაქსი',                     sub: `— ${cityName} | 24/7` },
        'ka:daily-workers':         { main: 'მუშები საათობრივად',                 sub: `— ${cityName} | 20 ₾/საათი` },
        // RU — страх → оффер
        'ru:daily-workers':         { main: `Грузчики от ${service.price_range?.low}₾/час`, sub: `в ${cityName} — платите за часы` },
        'ru:moving-service':        { main: 'Переезд 4.9★',                     sub: `в ${cityName}` },
        'ru:office-moving':         { main: 'Офисный переезд',                   sub: `в ${cityName} — без простоев` },
        'ru:piano-moving':          { main: 'Такелаж пианино',                   sub: `в ${cityName} — ремни, одеяла, защита` },
        'ru:garbage-removal':       { main: `Вывоз мусора от ${service.price_range?.low}₾`, sub: `в ${cityName} — загрузим сами` },
        'ru:furniture-assembly':    { main: 'Сборщик мебели',                    sub: `в ${cityName} — IKEA, шкафы, кровати` },
        'ru:cargo-taxi':            { main: 'Грузовое такси',                    sub: `в ${cityName} — 24/7, фиксированный тариф` },
        'ru:fridge-carry':          { main: 'Подъём холодильника',               sub: `в ${cityName} — любой этаж, без лифта` },
        'ru:after-repair-cleaning': { main: 'Уборка после ремонта',              sub: `в ${cityName} — под ключ` },
        'ru:apartment-cleaning':    { main: 'Уборка квартиры',                   sub: `в ${cityName} — проверенные клинеры` },
        'ru:office-cleaning':       { main: 'Уборка офиса',                      sub: `в ${cityName} — разово или по графику` },
        'ru:plumber':               { main: 'Сантехник срочно',                  sub: `в ${cityName} — выезд за 45 мин` },
        'ru:electrician':           { main: 'Электрик срочно',                   sub: `в ${cityName} — профессиональный выезд` },
        'ru:air-conditioner':       { main: 'Установка и ремонт кондиционера',   sub: `в ${cityName} — все марки` },
    };

    const defaultSub = locale === 'ru' ? `в ${cityName}` : locale === 'ka' ? `— ${cityName}` : `in ${cityName}`;
    const h1Override = h1Lookup[`${locale}:${serviceSlug}`];
    const h1Main = h1Override?.main ?? serviceName;
    const h1Sub = h1Override?.sub ?? defaultSub;

    // Динамический CTA — текст зависит от типа услуги
    const ctaLookup: Record<string, string> = {
        'ru:plumber':               'Вызвать мастера сейчас',
        'ru:electrician':           'Вызвать мастера сейчас',
        'ru:air-conditioner':       'Вызвать мастера сейчас',
        'ru:moving-service':        'Получить расчет в WhatsApp',
        'ru:office-moving':         'Получить расчет в WhatsApp',
        'ru:daily-workers':         'Заказать грузчиков',
        'ru:piano-moving':          'Заказать такелаж',
        'ru:cargo-taxi':            'Вызвать машину',
        'ru:garbage-removal':       'Вызвать бригаду',
        'ru:fridge-carry':          'Вызвать такелажников',
        'ru:furniture-assembly':    'Заказать сборщика',
        'ru:after-repair-cleaning': 'Узнать свободные даты',
        'ru:apartment-cleaning':    'Узнать свободные даты',
        'ru:office-cleaning':       'Узнать свободные даты',
        'en:plumber':               'Call a Plumber Now',
        'en:electrician':           'Call an Electrician Now',
        'en:air-conditioner':       'Book a Technician Now',
        'en:moving-service':        'Get a Moving Quote',
        'en:office-moving':         'Get an Office Moving Quote',
        'en:daily-workers':         'Book Hourly Workers',
        'en:piano-moving':          'Book Piano Movers',
        'en:cargo-taxi':            'Book a Cargo Taxi',
        'en:garbage-removal':       'Book a Crew',
        'en:fridge-carry':          'Book Appliance Movers',
        'en:furniture-assembly':    'Book an Assembler',
        'en:after-repair-cleaning': 'Check Available Slots',
        'en:apartment-cleaning':    'Check Available Slots',
        'en:office-cleaning':       'Check Available Slots',
    };

    // Траст-буллеты — 3 конкретных факта под H1
    const bulletsLookup: Record<string, string[]> = {
        'ru:moving-service':        ['Разборка/сборка включена', 'Упаковка плёнкой и коробками', 'Фиксированная цена'],
        'en:moving-service':        ['Furniture disassembly included', 'Wrapping & packing provided', 'Fixed price — no surprises'],
        'ru:office-moving':         ['Перевозим оргтехнику', 'Вечерний и ночной выезд', 'Фиксированная цена'],
        'en:office-moving':         ['IT equipment handled', 'Evening & night moves available', 'Fixed price quote'],
        'ru:daily-workers':         ['Платите только за часы', 'От 1 до 4 грузчиков', 'Выезд за 45 мин'],
        'en:daily-workers':         ['Pay only for hours worked', '1 to 4 workers available', '45-min arrival'],
        'ru:piano-moving':          ['Специальные ремни', 'Защитные одеяла', 'Любой этаж без лифта'],
        'en:piano-moving':          ['Piano straps & blankets', 'Grand & upright pianos', 'Any floor, no elevator needed'],
        'ru:cargo-taxi':            ['Мини-вен, Газель, 3 тонны', 'Грузчики по запросу', 'Работаем 24/7'],
        'en:cargo-taxi':            ['Minivan, box truck, 3-ton', 'Movers on request', 'Available 24/7'],
        'ru:fridge-carry':          ['Любой этаж без лифта', 'Такелажное оборудование', 'Без царапин'],
        'en:fridge-carry':          ['Any floor — no elevator', 'Professional rigging gear', 'No scratches guarantee'],
        'ru:garbage-removal':       ['Загружаем и вывозим сами', 'Официальный полигон', 'Любой этаж'],
        'en:garbage-removal':       ['We load & haul everything', 'Licensed disposal site', 'Any floor'],
        'ru:furniture-assembly':    ['Свои инструменты', 'IKEA и все бренды', 'Гарантия на сборку'],
        'en:furniture-assembly':    ['Tools provided', 'IKEA & all major brands', 'Assembly guaranteed'],
        'ru:after-repair-cleaning': ['Своя химия и инвентарь', 'Убираем строительную пыль', 'Готово к заселению'],
        'en:after-repair-cleaning': ['Supplies included', 'Construction dust removed', 'Move-in ready finish'],
        'ru:apartment-cleaning':    ['Своя химия и инвентарь', 'Приедем в удобное время', 'Гарантия результата'],
        'en:apartment-cleaning':    ['Supplies included', 'We come at your convenience', 'Satisfaction guaranteed'],
        'ru:office-cleaning':       ['Ранний и вечерний выезд', 'Своя химия', 'Разово или по графику'],
        'en:office-cleaning':       ['Early & late shifts', 'Supplies included', 'One-off or recurring'],
        'ru:plumber':               ['Срочный выезд за 45 мин', 'Все виды сантехники', 'Гарантия на работу'],
        'en:plumber':               ['Emergency 45-min arrival', 'All plumbing types', 'Work guaranteed'],
        'ru:electrician':           ['Срочный выезд за 45 мин', 'Безопасный монтаж', 'Все виды проводки'],
        'en:electrician':           ['Emergency 45-min arrival', 'Safe certified wiring', 'All electrical work'],
        'ru:air-conditioner':       ['Монтаж и ремонт', 'Все марки кондиционеров', 'Гарантия 12 месяцев'],
        'en:air-conditioner':       ['Installation & repair', 'All AC brands', '12-month warranty'],
    };

    const serviceKey = `${locale}:${serviceSlug}`;
    const isUrgent = ['plumber', 'electrician', 'air-conditioner'].includes(serviceSlug);
    const defaultCtaText = locale === 'ru' ? 'Написать в WhatsApp' : locale === 'ka' ? 'დაწერა WhatsApp-ში' : 'Book via WhatsApp';
    const ctaText = ctaLookup[serviceKey] ?? defaultCtaText;
    const bullets = bulletsLookup[serviceKey] ?? null;

    return (
        <main className="min-h-screen bg-[#FDFDFD] pb-[140px] md:pb-12">
            {/* Navigation Breadcrumb */}
            <nav className="container mx-auto px-4 py-8 max-w-6xl" aria-label="Breadcrumb">
                <Link href="/" className="text-gray-500 hover:text-emerald-700 flex items-center gap-2 text-sm font-bold transition-all hover:-translate-x-1 inline-flex">
                    <ArrowLeft size={16} aria-hidden="true" /> {t('back_to_home')}
                </Link>
            </nav>

            {/* Hero Header */}
            <section className="container mx-auto px-4 grid md:grid-cols-2 gap-16 items-center py-4 max-w-6xl">
                <div className="space-y-8">
                    <div className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-black border border-emerald-100 shadow-sm shadow-emerald-100/50">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        {t('delivery')}
                    </div>
                    <h1 className="text-5xl md:text-7xl font-[900] text-gray-900 leading-[1.1] tracking-tight">
                        {h1Main} <br /> <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">{h1Sub}</span>
                    </h1>
                    <div className="flex items-center gap-6 text-gray-500 font-bold">
                        <div className="flex items-center gap-1.5 text-yellow-500">
                            {[1, 2, 3, 4, 5].map(x => <Star key={x} size={20} fill="currentColor" aria-hidden="true" />)}
                            <span className="ml-2 font-black text-gray-900 text-lg">4.9</span>
                        </div>
                        <span className="text-gray-300" aria-hidden="true">|</span>
                        <div className="flex items-center gap-2 text-gray-700">
                            <MapPin size={20} className="text-emerald-500" /> {cityName}
                        </div>
                    </div>

                    <PriceTable service={service} />

                    {/* Unique service description — critical for indexing */}
                    {service.description && (
                        <p className="text-gray-500 font-medium text-lg leading-relaxed border-l-4 border-emerald-400 pl-5 py-1">
                            {service.description[locale as 'ka' | 'en' | 'ru']
                                .replace(/{city}|\[city\]/gi, cityName)
                                .replace(/{service}|\[service\]/gi, serviceName)}
                        </p>
                    )}

                    {bullets && (
                        <ul className="flex flex-col gap-2.5" aria-label="Service highlights">
                            {bullets.map((b, i) => (
                                <li key={i} className="flex items-center gap-2.5 text-gray-700 font-semibold text-base">
                                    <CheckCircle2 size={18} className="text-emerald-500 shrink-0" aria-hidden="true" />
                                    {b}
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className="pt-4">
                        <ServicePageClient ctaText={ctaText} isUrgent={isUrgent} />
                    </div>
                </div>

                <div className="relative group">
                    <div className="absolute -inset-4 bg-emerald-100/50 rounded-[4rem] blur-2xl group-hover:bg-emerald-200/50 transition-colors duration-500"></div>
                    <div className="aspect-[4/3] bg-emerald-100 rounded-[3rem] overflow-hidden shadow-2xl relative border-8 border-white">
                        <Image
                            src={(service as any).image || (category as any).image || 'https://images.unsplash.com/photo-1581578731548-c64695ce6958?q=80&w=1470&auto=format&fit=crop'}
                            alt={`${serviceName} - Mushebi.ge`}
                            fill
                            className="object-cover hover:scale-105 transition-transform duration-700"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            priority
                            quality={85}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/60 via-transparent to-transparent pointer-events-none"></div>
                    </div>

                    <div className="absolute -bottom-8 -left-8 bg-white p-6 rounded-[2rem] shadow-2xl border border-gray-50 space-y-3 max-w-[220px] animate-in slide-in-from-left-4 duration-1000">
                        <div className="flex items-center gap-3 text-emerald-600 font-black text-sm uppercase tracking-wider">
                            <ShieldCheck size={24} /> {t('guarantee')}
                        </div>
                        <p className="text-[11px] text-gray-400 font-bold leading-relaxed px-1">{t('guarantee_card_text')}</p>
                    </div>
                </div>
            </section>

            {/* Main Content Area */}
            <section className="container mx-auto px-4 max-w-6xl mt-32 space-y-32">

                {/* Verification Blocks */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="p-10 bg-white border border-gray-100 rounded-[2.5rem] shadow-xl shadow-gray-100/50 space-y-6 hover:border-emerald-200 transition-colors">
                        <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-2xl flex items-center justify-center"><Clock size={32} /></div>
                        <h2 className="font-black text-xl text-gray-900">{t('feature_1_title')}</h2>
                        <p className="text-gray-500 font-medium leading-relaxed">{t('feature_1_desc')}</p>
                    </div>
                    <div className="p-10 bg-white border border-emerald-100 rounded-[2.5rem] shadow-xl shadow-emerald-50/50 space-y-6">
                        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center"><Star size={32} /></div>
                        <h2 className="font-black text-xl text-gray-900">{t('feature_2_title')}</h2>
                        <p className="text-gray-500 font-medium leading-relaxed">{t('feature_2_desc')}</p>
                    </div>
                    <div className="p-10 bg-white border border-gray-100 rounded-[2.5rem] shadow-xl shadow-gray-100/50 space-y-6 hover:border-emerald-200 transition-colors">
                        <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-2xl flex items-center justify-center"><ShieldCheck size={32} /></div>
                        <h2 className="font-black text-xl text-gray-900">{t('feature_3_title')}</h2>
                        <p className="text-gray-500 font-medium leading-relaxed">{t('feature_3_desc')}</p>
                    </div>
                </div>

                {/* Reviews */}
                <div className="bg-emerald-900 rounded-[2.5rem] p-8 md:p-20 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-800 rounded-full -mr-40 -mt-40 blur-3xl opacity-50"></div>

                    <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-12 relative z-10 text-center md:text-left">
                        <h2 className="text-3xl md:text-5xl font-black">{t('reviews_title')}</h2>
                        <div className="bg-emerald-600 px-8 py-3 rounded-full font-bold cursor-pointer hover:bg-emerald-500 transition-colors shadow-lg hidden md:block">{t('write_review')}</div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 relative z-10">
                        {[1, 2].map(i => (
                            <div key={i} className="p-8 bg-white/10 backdrop-blur-sm rounded-[2rem] border border-white/10 hover:bg-white/20 transition-all">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-12 h-12 md:w-14 md:h-14 bg-emerald-500 rounded-2xl flex items-center justify-center font-black text-xl md:text-2xl text-white shadow-lg shrink-0">
                                        {i === 1 ? t('review_1_name')[0] : t('review_2_name')[0]}
                                    </div>
                                    <div>
                                        <div className="font-black text-lg md:text-xl">{i === 1 ? t('review_1_name') : t('review_2_name')}</div>
                                        <div className="flex text-emerald-400 gap-0.5 mt-1">
                                            {[1, 2, 3, 4, 5].map(x => <Star key={x} size={14} fill="currentColor" />)}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-emerald-50 font-medium text-base md:text-lg italic leading-relaxed">
                                    {i === 1 ? t('review_1_text') : t('review_2_text')}
                                </p>
                            </div>
                        ))}
                        <div className="md:hidden mt-4 text-center">
                            <div className="bg-emerald-600 px-8 py-4 rounded-2xl font-bold cursor-pointer hover:bg-emerald-500 transition-colors shadow-lg inline-block w-full">{t('cta')}</div>
                        </div>
                    </div>
                </div>

                {/* FAQ */}
                {service.faq && service.faq.length > 0 && (
                    <div className="max-w-4xl mx-auto">
                        <h2 className="text-4xl font-black text-gray-900 mb-12 text-center">{t('faq_title')}</h2>
                        <div className="space-y-6">
                            {service.faq.map((item, i) => {
                                const question = item.question[locale as 'ka' | 'ru' | 'en']
                                    .replace(/{city}|\[city\]/gi, cityName)
                                    .replace(/{service}|\[service\]/gi, serviceName);
                                const answer = item.answer[locale as 'ka' | 'ru' | 'en']
                                    .replace(/{city}|\[city\]/gi, cityName)
                                    .replace(/{service}|\[service\]/gi, serviceName);
                                
                                return (
                                    <details key={i} className="group bg-white border border-gray-100 rounded-[2rem] p-4 shadow-sm hover:shadow-md transition-shadow">
                                        <summary className="flex cursor-pointer items-center justify-between p-4 font-black text-xl text-gray-900 list-none">
                                            {question}
                                            <span className="w-10 h-10 bg-gray-50 text-emerald-600 rounded-xl flex items-center justify-center group-open:rotate-180 transition-transform shadow-inner">
                                                <Icons.ChevronDown size={20} />
                                            </span>
                                        </summary>
                                        <div className="px-5 pb-6 pt-2 text-gray-500 font-medium leading-relaxed text-lg">
                                            {answer}
                                        </div>
                                    </details>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Related Services (Cross-Selling) */}
                {(service as any).relatedServices && (service as any).relatedServices.length > 0 && (
                    <RelatedServicesBlock locale={locale} citySlug={citySlug} relatedSlugs={(service as any).relatedServices} />
                )}

                {/* Relevant Blog Posts */}
                <div className="max-w-5xl mx-auto py-12">
                    <div className="flex justify-between items-end mb-10">
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 mb-2">
                                {locale === 'ru' ? 'Полезные советы' : locale === 'ka' ? 'სასარგებლო რჩევები' : 'Useful Advice'}
                            </h2>
                            <p className="text-slate-500 font-medium italic">
                                {locale === 'ru' ? `Читайте в нашем блоге про ${serviceName}` : locale === 'ka' ? `გაიგეთ მეტი : ${serviceName}` : `Read more about ${serviceName}`}
                            </p>
                        </div>
                        <Link href="/blog" className="text-emerald-600 font-bold hover:underline mb-2">{locale === 'ru' ? 'Весь блог' : locale === 'ka' ? 'ყველა სტატია' : 'View All'} →</Link>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {require('@/data/blog').blogData.slice(0, 2).map((post: any) => (
                            <Link key={post.id} href={`/blog/${post.slug}`} className="group flex gap-5 bg-white p-5 rounded-3xl border border-slate-100 hover:shadow-xl transition-all">
                                <div className="relative w-32 h-32 shrink-0 rounded-2xl overflow-hidden">
                                    <Image src={post.thumbnail} alt={post.title[locale as 'ka' | 'ru' | 'en']} fill className="object-cover group-hover:scale-110 transition-transform" />
                                </div>
                                <div className="flex flex-col justify-center">
                                    <h3 className="font-black text-slate-900 leading-tight group-hover:text-emerald-600 transition-colors mb-2">
                                        {post.title[locale as 'ka' | 'ru' | 'en']}
                                    </h3>
                                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{post.readingTime} • {post.date}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Local SEO Areas */}
                <div className="py-12">
                    <div className="max-w-4xl mx-auto text-gray-400 text-sm leading-relaxed text-center">
                        <strong>{locale === 'ru' ? 'Обслуживаемые районы:' : locale === 'ka' ? 'მომსახურების არეალი:' : 'Service Areas:'}</strong> Vake, Saburtalo, Gldani, Didi Dighomi, Isani, Samgori, Avlabari, Didube, Nadzaladevi, Mtatsminda, Krtsanisi, Chugureti
                    </div>
                </div>

                {/* Other Cities Section */}
                <div className="py-20 border-t border-gray-100 text-center">
                    <h3 className="font-black text-gray-900 text-2xl mb-10">{t('popular_cities_title')} — {serviceName}</h3>
                    <div className="flex flex-wrap justify-center gap-4">
                        {citiesData.filter(c => c.slug !== citySlug).map(c => (
                            <Link key={c.slug} href={`/${categorySlug}/${serviceSlug}/${c.slug}`} className="px-8 py-4 bg-gray-50 rounded-2xl text-gray-500 hover:bg-emerald-600 hover:text-white transition-all font-bold shadow-sm hover:shadow-xl hover:-translate-y-1">
                                {c.name[locale as 'ka' | 'en' | 'ru']}
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify([
                        {
                            "@context": "https://schema.org",
                            "@type": "FAQPage",
                            "mainEntity": service.faq ? service.faq.map(item => ({
                                "@type": "Question",
                                "name": item.question[locale as 'ka' | 'ru' | 'en']
                                    .replace(/{city}|\[city\]/gi, cityName)
                                    .replace(/{service}|\[service\]/gi, serviceName),
                                "acceptedAnswer": {
                                    "@type": "Answer",
                                    "text": item.answer[locale as 'ka' | 'ru' | 'en']
                                        .replace(/{city}|\[city\]/gi, cityName)
                                        .replace(/{service}|\[service\]/gi, serviceName)
                                }
                            })) : []
                        },
                        {
                            "@context": "https://schema.org",
                            "@type": "BreadcrumbList",
                            "itemListElement": [
                                {
                                    "@type": "ListItem",
                                    "position": 1,
                                    "name": locale === 'ru' ? 'Главная' : locale === 'ka' ? 'მთავარი' : 'Home',
                                    "item": `https://mushebi.ge/${locale}`
                                },
                                {
                                    "@type": "ListItem",
                                    "position": 2,
                                    "name": category.name[locale as 'ka' | 'en' | 'ru'],
                                    "item": `https://mushebi.ge/${locale}/${categorySlug}`
                                },
                                {
                                    "@type": "ListItem",
                                    "position": 3,
                                    "name": `${serviceName} — ${cityName}`,
                                    "item": `https://mushebi.ge/${locale}/${categorySlug}/${serviceSlug}/${citySlug}`
                                }
                            ]
                        },
                        {
                            "@context": "https://schema.org",
                            "@type": "Service",
                            "name": serviceName,
                            "provider": {
                                "@type": "LocalBusiness",
                                "name": "Mushebi.ge",
                                "image": "https://mushebi.ge/logo.png",
                                "telephone": "+995599994875",
                                "url": "https://mushebi.ge"
                            },
                            "areaServed": { "@type": "City", "name": cityName },
                            "aggregateRating": {
                                "@type": "AggregateRating",
                                "ratingValue": "4.9",
                                "reviewCount": "247",
                                "bestRating": "5",
                                "worstRating": "1"
                            },
                            "offers": {
                                "@type": "Offer",
                                "price": service.price_range?.low,
                                "priceCurrency": "GEL",
                                "priceSpecification": {
                                    "@type": "UnitPriceSpecification",
                                    "price": service.price_range?.low,
                                    "priceCurrency": "GEL",
                                    "minPrice": service.price_range?.low,
                                    "maxPrice": service.price_range?.high
                                }
                            }
                        },
                        {
                            "@context": "https://schema.org",
                            "@type": "LocalBusiness",
                            "name": "Mushebi.ge",
                            "image": "https://mushebi.ge/logo.png",
                            "url": `https://mushebi.ge/${locale}/${categorySlug}/${serviceSlug}/${citySlug}`,
                            "telephone": "+995599994875",
                            "address": {
                                "@type": "PostalAddress",
                                "addressLocality": cityName,
                                "addressCountry": "GE"
                            },
                            "priceRange": `${service.price_range?.low}-${service.price_range?.high} GEL`,
                            "areaServed": { "@type": "City", "name": cityName },
                            "hasOfferCatalog": {
                                "@type": "OfferCatalog",
                                "name": serviceName
                            },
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
                        }
                    ])
                }}
            />
        </main>
    );
}
