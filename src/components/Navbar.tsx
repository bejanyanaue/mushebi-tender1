"use client";

import { Link as IntlLink, routing, usePathname, useRouter } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { ShieldCheck, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function Navbar() {
    const t = useTranslations('Footer'); // Reusing Footer translations for nav items
    const locale = useLocale();
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const router = useRouter();

    return (
        <nav className="sticky top-0 z-[60] bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm transition-all duration-300 supports-[backdrop-filter]:bg-white/60">
            <div className="container mx-auto px-4 h-20 flex items-center justify-between">
                <IntlLink href="/" className="group flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-lg shadow-slate-200 transition-transform group-hover:scale-105">
                        <ShieldCheck size={20} className="text-emerald-400" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-xl font-black text-slate-900 leading-none tracking-tight">Mushebi<span className="text-emerald-500">.ge</span></span>
                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">Premium Service</span>
                    </div>
                </IntlLink>

                <div className="flex items-center gap-8">
                    {/* Desktop Menu */}
                    <div className="hidden md:flex items-center gap-1 font-bold text-sm text-slate-500 bg-slate-50/50 p-1 rounded-full border border-slate-100">
                        <IntlLink href="/" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_services')}</IntlLink>
                        <IntlLink href="/#prices" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_prices')}</IntlLink>
                        <IntlLink href="/blog" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_blog')}</IntlLink>
                        <IntlLink href="/#districts" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_districts')}</IntlLink>
                        <IntlLink href="/#contact" className="px-5 py-2 rounded-full hover:bg-white hover:text-emerald-600 hover:shadow-sm transition-all">{t('nav_contact')}</IntlLink>
                    </div>

                    <div className="flex items-center gap-2 bg-white rounded-full p-1 border border-slate-100 shadow-sm">
                        {routing.locales.map((l) => (
                            <Link
                                key={l}
                                href={`/${l}${pathname === '/' ? '' : pathname}`}
                                className={`px-3 py-1.5 rounded-full text-xs font-black transition-all duration-300 ${locale === l
                                    ? 'bg-slate-900 text-white shadow-md'
                                    : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                {l.toUpperCase()}
                            </Link>
                        ))}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        className="md:hidden p-2 text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-expanded={isMobileMenuOpen}
                        aria-label="Toggle Navigation Menu"
                    >
                        {isMobileMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div className="md:hidden absolute top-20 left-0 w-full bg-white border-b border-slate-100 shadow-xl overflow-hidden animate-in slide-in-from-top-2 duration-300">
                    <div className="flex flex-col p-4 space-y-2">
                        <IntlLink href="/" onClick={() => setIsMobileMenuOpen(false)} className="px-5 py-3 rounded-xl font-bold text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.98] transition-all">{t('nav_services')}</IntlLink>
                        <IntlLink href="/#prices" onClick={() => setIsMobileMenuOpen(false)} className="px-5 py-3 rounded-xl font-bold text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.98] transition-all">{t('nav_prices')}</IntlLink>
                        <IntlLink href="/blog" onClick={() => setIsMobileMenuOpen(false)} className="px-5 py-3 rounded-xl font-bold text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.98] transition-all">{t('nav_blog')}</IntlLink>
                        <IntlLink href="/#districts" onClick={() => setIsMobileMenuOpen(false)} className="px-5 py-3 rounded-xl font-bold text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.98] transition-all">{t('nav_districts')}</IntlLink>
                        <IntlLink href="/#contact" onClick={() => setIsMobileMenuOpen(false)} className="px-5 py-3 rounded-xl font-bold text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.98] transition-all">{t('nav_contact')}</IntlLink>
                    </div>
                </div>
            )}
        </nav>
    );
}
