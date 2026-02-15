"use client";

import { useTranslations, useLocale } from "next-intl";
import { Tag, BadgeInfo } from "lucide-react";

export default function PriceTable({ service }: { service: any }) {
    const t = useTranslations("ServicePage");
    const locale = useLocale();

    // Safety check
    if (!service || !service.price_range) return null;

    const serviceName = service.name[locale as 'ka' | 'en' | 'ru'];

    return (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-premium overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shadow-sm">
                        <Tag size={20} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h3 className="font-black text-xl text-slate-800 leading-tight">
                            {t("price_range", { service: serviceName, city: '' })}
                        </h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mt-1">
                            Fixed Price Guarantee
                        </p>
                    </div>
                </div>
            </div>

            <div className="p-8">
                <div className="flex flex-col md:flex-row justify-between md:items-center p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-colors gap-4 text-center md:text-left">
                    <div className="space-y-1.5 w-full md:w-auto">
                        <span className="text-slate-900 font-extrabold block text-lg">{serviceName}</span>
                        <div className="flex items-center justify-center md:justify-start gap-2">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Standard Service</span>
                        </div>
                    </div>
                    <div className="w-full md:w-auto border-t md:border-t-0 pt-4 md:pt-0 border-slate-200 text-center md:text-right">
                        <span className="text-4xl font-black text-slate-900 tracking-tight block">
                            {service.price_range.low} - {service.price_range.high} <span className="text-2xl text-slate-400 font-bold">₾</span>
                        </span>
                    </div>
                </div>

                <div className="mt-6 flex items-start gap-3 bg-blue-50/50 p-4 rounded-xl border border-blue-50/50">
                    <BadgeInfo size={18} className="text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-600/80 font-bold leading-relaxed">
                        The final price is fixed before work starts. No hidden fees. Payment is made directly to the master after work is completed.
                    </p>
                </div>
            </div>
        </div>
    );
}
