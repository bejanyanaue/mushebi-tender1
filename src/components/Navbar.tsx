"use client";

import { Link, routing, usePathname, useRouter } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { Globe, ShieldCheck } from 'lucide-react';

export default function Navbar() {
    const t = useTranslations('Footer'); // Reusing Footer translations for nav items
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();

    const handleLocaleChange = (newLocale: string) => {
        router.replace(pathname, { locale: newLocale as any });
    };

    return (
        <nav className="sticky top-0 z-[60] bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm transition-all duration-300 supports-[backdrop-filter]:bg-white/60">
            <div className="container mx-auto px-4 h-20 flex items-center justify-between">
                <Link href="/" className="group flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-lg shadow-slate-200 transition-transform group-hover:scale-105">
                        <ShieldCheck size={20} className="text-emerald-400" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-xl font-black text-slate-900 leading-none tracking-tight">Mushebi<span className="text-emerald-500">.ge</span></span>
                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">Premium Service</span>
                    </div>
                </Link>

                <div className="flex items-center gap-8">
                    {/* Desktop Menu */}
                    <div className="hidden md:flex items-center gap-1 font-bold text-sm text-slate-500 bg-slate-50/50 p-1 rounded-full border border-slate-100">
                        <Link href="/" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_services')}</Link>
                        <Link href="#prices" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_prices')}</Link>
                        <Link href="#districts" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_districts')}</Link>
                        <Link href="#contact" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_contact')}</Link>
                    </div>

                    <div className="flex items-center gap-2 bg-white rounded-full p-1 border border-slate-100 shadow-sm">
                        {routing.locales.map((l) => (
                            <button
                                key={l}
                                onClick={() => handleLocaleChange(l)}
                                className={`px-3 py-1.5 rounded-full text-xs font-black transition-all duration-300 ${locale === l
                                    ? 'bg-slate-900 text-white shadow-md'
                                    : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                {l.toUpperCase()}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </nav>
    );
}
