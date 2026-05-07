"use client";

import { usePathname } from "@/i18n/routing";
import { useTranslations, useLocale } from "next-intl";
import { trackEvent } from "@/lib/analytics";

const PHONE = "995599994875";

function PhoneIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 text-white">
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.87a19.79 19.79 0 01-3.07-8.67A2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14v2.92z" />
        </svg>
    );
}

function WhatsAppIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 text-white" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
    );
}

function ViberIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 text-white" xmlns="http://www.w3.org/2000/svg">
            <path d="M11.398.002C8.275.028 3.766.795 1.888 4.527.88 6.537.546 8.595.504 10.7c-.044 2.107-.086 6.051 3.706 7.113h.004l-.004 1.63s-.025.668.414 1.003c.487.388 1.04.194 1.66-.418.33-.327.784-.804 1.125-1.185 3.102.261 5.485-.335 5.76-.422.626-.2 4.172-.657 4.748-5.355.595-4.845-.29-7.903-1.83-9.284l-.002-.002c-.44-.418-2.19-1.71-4.683-1.778zm.056 1.555c2.095.054 3.577 1.126 3.917 1.432l.003.003c1.27 1.144 1.965 3.785 1.443 7.959-.476 3.878-3.24 4.16-3.77 4.326-.224.072-2.373.594-5.087.42 0 0-2.017 2.432-2.645 3.063-.098.1-.21.14-.284.12-.105-.026-.134-.154-.133-.34l.016-3.28s-.003 0 0 0c-3.16-.877-2.974-4.146-2.935-5.973.039-1.828.31-3.62 1.14-5.326 1.547-3.12 5.452-3.46 8.335-3.404zm-.169 2.04c-.357 0-.357.556 0 .56 2.822.07 5.194 1.71 5.222 5.453.003.357.56.354.558-.004-.03-4.054-2.617-5.942-5.78-6.01zm-2.3 1.633c-.37-.02-.758.26-.97.598-.284.452-.354.94-.14 1.487.562 1.444 1.26 2.484 2.254 3.354.995.87 2.148 1.405 3.572 1.726.536.121 1.04.007 1.423-.315.345-.291.563-.744.52-1.26-.02-.246-.184-.512-.417-.664l-1.468-.9c-.232-.143-.51-.12-.716.111l-.527.597c-.163.183-.41.22-.617.122-.88-.421-1.536-.967-2.077-1.835-.126-.2-.083-.44.1-.585l.56-.44c.25-.197.314-.543.155-.814l-.89-1.44c-.127-.204-.31-.327-.5-.34l-.063-.002zm3.465.695c-.355.01-.343.565.012.556 1.284-.03 2.297.924 2.314 2.337.004.356.56.355.557-.001-.02-1.726-1.27-2.916-2.883-2.892zm-.745 1.23c-.353.024-.32.58.034.557.666-.042 1.118.476 1.1 1.16-.008.355.546.37.553.013.023-.977-.657-1.774-1.687-1.73z" />
        </svg>
    );
}

export default function StickyCommBar() {
    const pathname = usePathname();
    const t = useTranslations("StickyBar");
    const locale = useLocale();

    if (pathname.includes("/admin")) return null;

    const handleCall = () => {
        trackEvent("generate_lead", { method: "phone", source: "sticky_bar", locale });
        window.location.href = `tel:+${PHONE}`;
    };

    const handleWhatsApp = () => {
        trackEvent("generate_lead", { method: "whatsapp", source: "sticky_bar", locale });
        const waText = encodeURIComponent(t("wa_message"));
        window.open(`https://wa.me/${PHONE}?text=${waText}`, "_blank", "noopener,noreferrer");
    };

    const handleViber = () => {
        trackEvent("generate_lead", { method: "viber", source: "sticky_bar", locale });
        window.open(`viber://chat?number=%2B${PHONE}`, "_blank", "noopener,noreferrer");
    };

    const btnBase = [
        "w-[64px] h-[64px]",
        "flex items-center justify-center",
        "rounded-[22%]",
        "shadow-[0_10px_25px_rgba(0,0,0,0.22)]",
        "active:scale-90 transition-transform duration-100",
        "select-none",
    ].join(" ");

    return (
        <nav
            aria-label={t("aria_label")}
            className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none"
        >
            {/* ── MOBILE ── */}
            <div className="md:hidden flex justify-center gap-7 px-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-3">
                <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
                    <button
                        onClick={handleCall}
                        aria-label={t("call")}
                        className={btnBase}
                        style={{ background: "linear-gradient(160deg, #5de06a 0%, #34b845 100%)" }}
                    >
                        <PhoneIcon />
                    </button>
                    <span className="text-[11px] font-semibold text-slate-700 leading-none">{t("call")}</span>
                </div>

                <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
                    <button
                        onClick={handleWhatsApp}
                        aria-label={t("whatsapp")}
                        className={btnBase}
                        style={{ background: "linear-gradient(160deg, #3de07a 0%, #1aaa52 100%)" }}
                    >
                        <WhatsAppIcon />
                    </button>
                    <span className="text-[11px] font-semibold text-[#1aaa52] leading-none">WhatsApp</span>
                </div>

                <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
                    <button
                        onClick={handleViber}
                        aria-label={t("viber")}
                        className={btnBase}
                        style={{ background: "linear-gradient(160deg, #9b8fff 0%, #5b4ad6 100%)" }}
                    >
                        <ViberIcon />
                    </button>
                    <span className="text-[11px] font-semibold text-[#5b4ad6] leading-none">Viber</span>
                </div>
            </div>

            {/* ── DESKTOP ── */}
            <div className="hidden md:flex items-center justify-center gap-3 px-6 py-3 bg-white/90 backdrop-blur-md border-t border-gray-100 shadow-[0_-4px_24px_rgba(0,0,0,0.08)]">
                <button
                    onClick={handleCall}
                    aria-label={t("call")}
                    className="flex items-center gap-2.5 px-6 py-3 rounded-xl font-bold text-white text-sm transition-transform active:scale-95 pointer-events-auto"
                    style={{ background: "linear-gradient(160deg, #5de06a 0%, #34b845 100%)" }}
                >
                    <PhoneIcon />
                    <span>59999-48-75</span>
                </button>

                <button
                    onClick={handleWhatsApp}
                    aria-label={t("whatsapp")}
                    className="flex items-center gap-2.5 px-8 py-3 rounded-xl font-bold text-white text-sm transition-transform active:scale-95 pointer-events-auto"
                    style={{ background: "linear-gradient(160deg, #3de07a 0%, #1aaa52 100%)" }}
                >
                    <WhatsAppIcon />
                    <span>WhatsApp</span>
                </button>

                <button
                    onClick={handleViber}
                    aria-label={t("viber")}
                    className="flex items-center gap-2.5 px-6 py-3 rounded-xl font-bold text-white text-sm transition-transform active:scale-95 pointer-events-auto"
                    style={{ background: "linear-gradient(160deg, #9b8fff 0%, #5b4ad6 100%)" }}
                >
                    <ViberIcon />
                    <span>Viber</span>
                </button>
            </div>
        </nav>
    );
}
