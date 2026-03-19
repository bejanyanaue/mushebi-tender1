"use client";

import { Phone } from "lucide-react";
import { usePathname } from "@/i18n/routing";
import { trackWhatsAppClick, trackPhoneClick } from "@/lib/analytics";
import { useTranslations } from 'next-intl';

export default function FloatingActions() {
    const pathname = usePathname();
    const t = useTranslations('Footer');

    // Hide on admin routes if any, or specific paths
    if (pathname.includes('/admin')) return null;

    const handleWhatsApp = () => {
        trackWhatsAppClick('floating');
        window.open('https://wa.me/995599994875?text=Hello,%20I%20need%20help', '_blank');
    };

    const handleCall = () => {
        trackPhoneClick('floating');
        window.location.href = 'tel:+995599994875';
    };

    // Detect service pages (pattern: /transport/moving-service/tbilisi = 3+ segments)
    // On these pages, StickyCTA already shows WhatsApp + Call on mobile
    const segments = pathname.split('/').filter(Boolean);
    const isServicePage = segments.length >= 3;

    return (
        <div className={`fixed right-4 bottom-24 md:bottom-8 z-40 flex flex-col gap-3 ${isServicePage ? 'hidden md:flex' : ''}`}>
            {/* WhatsApp Button */}
            <button
                onClick={handleWhatsApp}
                className="w-14 h-14 bg-[#25D366] text-white rounded-full shadow-xl flex items-center justify-center hover:scale-110 hover:shadow-2xl transition-all duration-300 group relative"
                aria-label={t('chat_whatsapp')}
            >
                <svg viewBox="0 0 24 24" className="w-7 h-7 fill-current group-hover:animate-pulse" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                <span className="absolute right-full mr-3 bg-white text-gray-800 px-3 py-1 rounded-lg text-sm font-bold shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap hidden md:block">
                    {t('chat_whatsapp')}
                </span>
            </button>

            {/* Phone Button (Desktop mostly, mobile has sticky bar) */}
            <button
                onClick={handleCall}
                className="w-14 h-14 bg-emerald-600 text-white rounded-full shadow-xl flex items-center justify-center hover:scale-110 hover:shadow-2xl transition-all duration-300 md:flex hidden group relative"
                aria-label={t('call_now')}
            >
                <Phone size={24} fill="currentColor" className="group-hover:animate-wiggle" />
                <span className="absolute right-full mr-3 bg-white text-gray-800 px-3 py-1 rounded-lg text-sm font-bold shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {t('call_now')}
                </span>
            </button>
        </div>
    );
}
