"use client";

import { MessageCircle, Phone } from "lucide-react";
import { usePathname } from "@/i18n/routing";

export default function FloatingActions() {
    const pathname = usePathname();

    // Hide on admin routes if any, or specific paths
    if (pathname.includes('/admin')) return null;

    const handleWhatsApp = () => {
        window.open('https://wa.me/995599994875?text=Hello,%20I%20need%20help', '_blank');
    };

    const handleCall = () => {
        window.location.href = 'tel:+995599994875';
    };

    return (
        <div className="fixed right-4 bottom-24 md:bottom-8 z-40 flex flex-col gap-3">
            {/* WhatsApp Button */}
            <button
                onClick={handleWhatsApp}
                className="w-14 h-14 bg-[#25D366] text-white rounded-full shadow-xl flex items-center justify-center hover:scale-110 hover:shadow-2xl transition-all duration-300 group relative"
                aria-label="Contact on WhatsApp"
            >
                <MessageCircle size={28} fill="currentColor" className="group-hover:animate-pulse" />
                <span className="absolute right-full mr-3 bg-white text-gray-800 px-3 py-1 rounded-lg text-sm font-bold shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap hidden md:block">
                    Chat on WhatsApp
                </span>
            </button>

            {/* Phone Button (Desktop mostly, mobile has sticky bar) */}
            <button
                onClick={handleCall}
                className="w-14 h-14 bg-emerald-600 text-white rounded-full shadow-xl flex items-center justify-center hover:scale-110 hover:shadow-2xl transition-all duration-300 md:flex hidden group relative"
                aria-label="Call Now"
            >
                <Phone size={24} fill="currentColor" className="group-hover:animate-wiggle" />
                <span className="absolute right-full mr-3 bg-white text-gray-800 px-3 py-1 rounded-lg text-sm font-bold shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Call Now
                </span>
            </button>
        </div>
    );
}
