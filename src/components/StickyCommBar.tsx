"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/routing";
import { useTranslations, useLocale } from "next-intl";
import { trackEvent } from "@/lib/analytics";

const PHONE = "995599994875";

function WhatsAppIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
    );
}

function ViberIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M11.398.002C8.275.028 3.766.795 1.888 4.527.88 6.537.546 8.595.504 10.7c-.044 2.107-.086 6.051 3.706 7.113h.004l-.004 1.63s-.025.668.414 1.003c.487.388 1.04.194 1.66-.418.33-.327.784-.804 1.125-1.185 3.102.261 5.485-.335 5.76-.422.626-.2 4.172-.657 4.748-5.355.595-4.845-.29-7.903-1.83-9.284l-.002-.002c-.44-.418-2.19-1.71-4.683-1.778zm.056 1.555c2.095.054 3.577 1.126 3.917 1.432l.003.003c1.27 1.144 1.965 3.785 1.443 7.959-.476 3.878-3.24 4.16-3.77 4.326-.224.072-2.373.594-5.087.42 0 0-2.017 2.432-2.645 3.063-.098.1-.21.14-.284.12-.105-.026-.134-.154-.133-.34l.016-3.28s-.003 0 0 0c-3.16-.877-2.974-4.146-2.935-5.973.039-1.828.31-3.62 1.14-5.326 1.547-3.12 5.452-3.46 8.335-3.404zm-.169 2.04c-.357 0-.357.556 0 .56 2.822.07 5.194 1.71 5.222 5.453.003.357.56.354.558-.004-.03-4.054-2.617-5.942-5.78-6.01zm-2.3 1.633c-.37-.02-.758.26-.97.598-.284.452-.354.94-.14 1.487.562 1.444 1.26 2.484 2.254 3.354.995.87 2.148 1.405 3.572 1.726.536.121 1.04.007 1.423-.315.345-.291.563-.744.52-1.26-.02-.246-.184-.512-.417-.664l-1.468-.9c-.232-.143-.51-.12-.716.111l-.527.597c-.163.183-.41.22-.617.122-.88-.421-1.536-.967-2.077-1.835-.126-.2-.083-.44.1-.585l.56-.44c.25-.197.314-.543.155-.814l-.89-1.44c-.127-.204-.31-.327-.5-.34l-.063-.002zm3.465.695c-.355.01-.343.565.012.556 1.284-.03 2.297.924 2.314 2.337.004.356.56.355.557-.001-.02-1.726-1.27-2.916-2.883-2.892zm-.745 1.23c-.353.024-.32.58.034.557.666-.042 1.118.476 1.1 1.16-.008.355.546.37.553.013.023-.977-.657-1.774-1.687-1.73z" />
        </svg>
    );
}

export default function StickyCommBar() {
    const pathname = usePathname();
    const t = useTranslations("StickyBar");
    const locale = useLocale();
    const [visible, setVisible] = useState(true);
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const lastScrollY = useRef(0);
    const ticking = useRef(false);

    if (pathname.includes("/admin")) return null;

    useEffect(() => {
        const handleScroll = () => {
            if (ticking.current) return;
            ticking.current = true;
            requestAnimationFrame(() => {
                const currentY = window.scrollY;
                if (currentY < 80) {
                    setVisible(true);
                } else if (currentY > lastScrollY.current + 8) {
                    setVisible(false);
                } else if (currentY < lastScrollY.current - 4) {
                    setVisible(true);
                }
                lastScrollY.current = currentY;
                ticking.current = false;
            });
        };
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return;
        const onResize = () => {
            setKeyboardOpen(vv.height / window.innerHeight < 0.7);
        };
        vv.addEventListener("resize", onResize);
        return () => vv.removeEventListener("resize", onResize);
    }, []);

    const handleCall = () => {
        trackEvent("click_call", { source: "sticky_bar", locale });
        window.location.href = `tel:+${PHONE}`;
    };

    const handleWhatsApp = () => {
        trackEvent("click_whatsapp", { source: "sticky_bar", locale });
        const waText = encodeURIComponent(t("wa_message"));
        window.open(`https://wa.me/${PHONE}?text=${waText}`, "_blank", "noopener,noreferrer");
    };

    const handleViber = () => {
        trackEvent("click_viber", { source: "sticky_bar", locale });
        window.open(`viber://chat?number=%2B${PHONE}`, "_blank", "noopener,noreferrer");
    };

    const hidden = !visible || keyboardOpen;

    return (
        <div
            role="navigation"
            aria-label={t("aria_label")}
            className={[
                "fixed bottom-0 left-0 right-0 z-50 md:hidden",
                "bg-white/90 dark:bg-slate-900/90",
                "backdrop-blur-xl",
                "border-t border-slate-200/60 dark:border-slate-700/60",
                "shadow-[0_-4px_24px_-4px_rgba(0,0,0,0.10)]",
                "pb-[env(safe-area-inset-bottom,0px)]",
                "transition-transform duration-300 ease-out will-change-transform",
                hidden ? "translate-y-full" : "translate-y-0",
            ].join(" ")}
        >
            <div className="flex items-stretch mx-auto w-full max-w-sm px-2 pt-2 pb-1 gap-1.5 [@media(max-width:375px)]:gap-1">

                {/* ── CALL ── */}
                <button
                    onClick={handleCall}
                    aria-label={t("call")}
                    className="flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[52px] flex-1 rounded-xl px-1 bg-slate-100 dark:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 active:scale-95 transition-all duration-150"
                >
                    <svg viewBox="0 0 24 24" className="w-5 h-5 text-slate-800 dark:text-slate-100" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.87a19.79 19.79 0 01-3.07-8.67A2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14v2.92z" />
                    </svg>
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                        {t("call")}
                    </span>
                </button>

                {/* ── WHATSAPP ── */}
                <button
                    onClick={handleWhatsApp}
                    aria-label={t("whatsapp")}
                    className="flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[52px] flex-1 rounded-xl px-1 bg-[#25D366]/10 dark:bg-[#25D366]/15 active:bg-[#25D366]/20 active:scale-95 transition-all duration-150"
                >
                    <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-semibold text-[#1a9e4e] dark:text-[#25D366] leading-tight">
                        WA
                    </span>
                </button>

                {/* ── VIBER ── */}
                <button
                    onClick={handleViber}
                    aria-label={t("viber")}
                    className="flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[52px] flex-1 rounded-xl px-1 bg-[#7360F2]/10 dark:bg-[#7360F2]/15 active:bg-[#7360F2]/20 active:scale-95 transition-all duration-150"
                >
                    <ViberIcon className="w-5 h-5 text-[#7360F2]" />
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-semibold text-[#5a4ac7] dark:text-[#7360F2] leading-tight">
                        Viber
                    </span>
                </button>

            </div>
        </div>
    );
}
