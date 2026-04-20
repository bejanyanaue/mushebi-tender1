"use client";

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react';

export default function Footer() {
    const t = useTranslations('Footer');

    return (
        <footer className="bg-slate-900 text-slate-300 py-16 px-4">
            <div className="container mx-auto max-w-6xl">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
                    {/* Brand Column */}
                    <div className="space-y-6">
                        <Link href="/" className="text-3xl font-black text-white flex items-center gap-2">
                            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center text-white text-xl">M</div>
                            Mushebi<span className="text-emerald-500">.ge</span>
                        </Link>
                        <p className="text-slate-400 font-medium leading-relaxed">
                            {t('brand_desc')}
                        </p>
                    </div>

                    {/* Navigation */}
                    <div>
                        <h3 className="text-white font-bold text-lg mb-6">{t('nav_title')}</h3>
                        <ul className="space-y-4 font-medium">
                            <li><Link href="/" className="hover:text-emerald-400 transition block">{t('nav_services')}</Link></li>
                            <li><Link href="/#prices" className="hover:text-emerald-400 transition block">{t('nav_prices')}</Link></li>
                            <li><Link href="/#districts" className="hover:text-emerald-400 transition block">{t('nav_districts')}</Link></li>
                            <li><Link href="/blog" className="hover:text-emerald-400 transition block">{t('nav_blog')}</Link></li>
                            <li><Link href="/vacancies" className="hover:text-emerald-400 transition block">{t('nav_vacancies')}</Link></li>
                            <li><Link href="/#contact" className="hover:text-emerald-400 transition block">{t('nav_contact')}</Link></li>
                        </ul>
                    </div>

                    {/* Contacts */}
                    <div>
                        <h3 className="text-white font-bold text-lg mb-6">{t('contact_title')}</h3>
                        <ul className="space-y-4 font-medium">
                            <li>
                                <a href="tel:+995599994875" className="flex items-center gap-3 hover:text-white transition group">
                                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:bg-emerald-600 transition">
                                        <Phone size={18} />
                                    </div>
                                    +995 599 994 875
                                </a>
                            </li>
                            <li>
                                <a href="https://wa.me/995599994875" target="_blank" className="flex items-center gap-3 hover:text-white transition group">
                                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:bg-[#25D366] transition">
                                        <MessageCircle size={18} />
                                    </div>
                                    WhatsApp
                                </a>
                            </li>
                            <li>
                                <a href="mailto:info@mushebi.ge" className="flex items-center gap-3 hover:text-white transition group">
                                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:bg-blue-600 transition">
                                        <Mail size={18} />
                                    </div>
                                    info@mushebi.ge
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">
                                    <MapPin size={18} />
                                </div>
                                {t('address')}
                            </li>
                        </ul>
                    </div>

                    {/* Working Hours */}
                    <div>
                        <h3 className="text-white font-bold text-lg mb-6">{t('hours_title')}</h3>
                        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
                            <div className="flex items-center gap-3">
                                <Clock className="text-emerald-500" size={24} />
                                <div>
                                    <div className="text-white font-bold">{t('hours_247')}</div>
                                    <div className="text-sm text-emerald-400 font-bold">{t('hours_daily')}</div>
                                </div>
                            </div>
                            <div className="h-px bg-slate-700 my-2"></div>
                            <ul className="text-sm space-y-2 text-slate-400">
                                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div> {t('benefit_fast')}</li>
                                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div> {t('benefit_free')}</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm font-medium text-slate-500">
                    <div>{t('copyright')}</div>
                    <div className="flex gap-6">
                        <a href="#" className="hover:text-white transition">{t('privacy_policy')}</a>
                        <a href="#" className="hover:text-white transition">{t('terms_of_service')}</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
