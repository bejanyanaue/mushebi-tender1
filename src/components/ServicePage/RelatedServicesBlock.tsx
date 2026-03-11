import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import servicesData from '@/data/services';
import { ArrowRight } from 'lucide-react';

interface RelatedServicesBlockProps {
    locale: string;
    citySlug: string;
    relatedSlugs: string[];
}

export default async function RelatedServicesBlock({ locale, citySlug, relatedSlugs }: RelatedServicesBlockProps) {
    if (!relatedSlugs || relatedSlugs.length === 0) return null;

    const t = await getTranslations({ locale, namespace: 'ServicePage' });

    // Find the full service objects
    const relatedServices = [];
    for (const slug of relatedSlugs) {
        for (const cat of servicesData) {
            const found = cat.services.find(s => s.slug === slug);
            if (found) {
                relatedServices.push({ service: found, categorySlug: cat.slug });
                break;
            }
        }
    }

    if (relatedServices.length === 0) return null;

    return (
        <div className="py-12 border-t border-gray-100 mt-16">
            <div className="max-w-5xl mx-auto">
                <div className="mb-10">
                    <h2 className="text-3xl font-black text-slate-900 mb-2">
                        {t('related_services')}
                    </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {relatedServices.map((item, idx) => {
                        const serviceName = item.service.name[locale as 'ka' | 'ru' | 'en'] || item.service.name.en;
                        const priceFrom = item.service.price_range?.low;
                        const href = `/${item.categorySlug}/${item.service.slug}/${citySlug}`;

                        const priceText = locale === 'ru'
                            ? `от ${priceFrom} ₾`
                            : locale === 'ka'
                                ? `${priceFrom} ₾-დან`
                                : `from ${priceFrom} GEL`;

                        return (
                            <Link
                                key={idx}
                                href={href}
                                className="group bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-emerald-200 transition-all duration-300 flex flex-col justify-between"
                            >
                                <div>
                                    <h3 className="text-xl font-bold text-slate-800 group-hover:text-emerald-600 transition-colors mb-3 leading-tight">
                                        {serviceName}
                                    </h3>
                                    {priceFrom && (
                                        <div className="inline-block px-4 py-1.5 bg-emerald-50 border border-emerald-100 text-emerald-700 font-bold text-sm rounded-full">
                                            {priceText}
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center text-slate-500 group-hover:text-emerald-500 font-bold text-sm mt-6 transition-colors">
                                    <span>{t('cta')}</span>
                                    <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
