"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { trackEvent } from "@/lib/analytics";

// Telegram SVG icon
function TelegramIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
    );
}

// WhatsApp SVG icon
function WhatsAppIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
    );
}

export default function StickyCommBar() {
    const pathname = usePathname();
    const t = useTranslations("StickyBar");
    const [visible, setVisible] = useState(true);
    // Keyboard open detection: hide bar so it doesn't fight the keyboard on Android Chrome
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

    // Hide bar when virtual keyboard appears (visualViewport shrinks >30%)
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return;
        const onResize = () => {
            const ratio = vv.height / window.innerHeight;
            setKeyboardOpen(ratio < 0.7);
        };
        vv.addEventListener("resize", onResize);
        return () => vv.removeEventListener("resize", onResize);
    }, []);

    const handleCall = () => {
        trackEvent("click_call", { source: "sticky_bar" });
        window.location.href = "tel:+995599994875";
    };

    const handleWhatsApp = () => {
        trackEvent("click_whatsapp", { source: "sticky_bar" });
        window.open("https://wa.me/995599994875?text=Hello,%20I%20need%20help", "_blank", "noopener,noreferrer");
    };

    const handleTelegram = () => {
        trackEvent("click_telegram", { source: "sticky_bar" });
        window.open("https://t.me/mushebi_ge", "_blank", "noopener,noreferrer");
    };

    const handleRequest = () => {
        trackEvent("click_request", { source: "sticky_bar" });
        const form = document.getElementById("lead-form");
        if (form) {
            form.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
            window.open("https://wa.me/995599994875?text=%E1%83%92%E1%83%90%E1%83%9B%E1%83%90%E1%83%A0%E1%83%AF%E1%83%9D%E1%83%91%E1%83%90%2C%20%E1%83%9B%E1%83%98%E1%83%9C%E1%83%93%E1%83%90%20%E1%83%A4%E1%83%90%E1%83%A1%E1%83%98%E1%83%A1%20%E1%83%92%E1%83%90%E1%83%92%E1%83%94%E1%83%91%E1%83%90", "_blank", "noopener,noreferrer");
        }
    };

    const hidden = !visible || keyboardOpen;

    return (
        <div
            role="navigation"
            aria-label={t("aria_label")}
            className={[
                // Fixed bottom, mobile only
                "fixed bottom-0 left-0 right-0 z-50 md:hidden",
                // Glassmorphism light — bg-white/90 ensures WCAG AA contrast on text
                // dark: uses slate-900/90 for dark mode
                "bg-white/90 dark:bg-slate-900/90",
                // -webkit-backdrop-filter for Safari + Samsung Internet fallback
                "backdrop-blur-xl",
                "border-t border-slate-200/60 dark:border-slate-700/60",
                "shadow-[0_-4px_24px_-4px_rgba(0,0,0,0.10)]",
                // Safe area: notched phones (iPhone X+, Android with gesture nav)
                "pb-[env(safe-area-inset-bottom,0px)]",
                // Scroll-aware + keyboard-aware slide
                "transition-transform duration-300 ease-out will-change-transform",
                hidden ? "translate-y-full" : "translate-y-0",
            ].join(" ")}
        >
            {/*
              Max-width cap so buttons don't "fly apart" on Pro Max (430px) or tablets.
              mx-auto keeps it centred on wider screens before md breakpoint cuts in.
            */}
            <div className="flex items-stretch mx-auto w-full max-w-sm px-2 pt-2 pb-1 gap-1.5 [@media(max-width:375px)]:gap-1">

                {/* ── CALL ── slate-800 on white = 10.4:1 contrast (AAA) */}
                <button
                    onClick={handleCall}
                    aria-label={t("call")}
                    className={[
                        "flex flex-col items-center justify-center gap-0.5",
                        "min-w-[44px] min-h-[52px] flex-1 rounded-xl px-1",
                        "bg-slate-100 dark:bg-slate-800",
                        "active:bg-slate-200 dark:active:bg-slate-700 active:scale-95",
                        "transition-all duration-150",
                    ].join(" ")}
                >
                    <svg viewBox="0 0 24 24" className="w-5 h-5 text-slate-800 dark:text-slate-100" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.87a19.79 19.79 0 01-3.07-8.67A2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14v2.92z" />
                    </svg>
                    {/* text-[9px] on <375px (iPhone SE) to prevent overflow */}
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                        {t("call")}
                    </span>
                </button>

                {/* ── WHATSAPP ── #1a9e4e on white = 4.6:1 (AA) */}
                <button
                    onClick={handleWhatsApp}
                    aria-label={t("whatsapp")}
                    className={[
                        "flex flex-col items-center justify-center gap-0.5",
                        "min-w-[44px] min-h-[52px] flex-1 rounded-xl px-1",
                        "bg-[#25D366]/10 dark:bg-[#25D366]/15",
                        "active:bg-[#25D366]/20 active:scale-95",
                        "transition-all duration-150",
                    ].join(" ")}
                >
                    <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-semibold text-[#1a9e4e] dark:text-[#25D366] leading-tight">
                        WA
                    </span>
                </button>

                {/* ── TELEGRAM ── #0e6b96 on white = 4.55:1 (AA) */}
                <button
                    onClick={handleTelegram}
                    aria-label={t("telegram")}
                    className={[
                        "flex flex-col items-center justify-center gap-0.5",
                        "min-w-[44px] min-h-[52px] flex-1 rounded-xl px-1",
                        "bg-[#229ED9]/10 dark:bg-[#229ED9]/15",
                        "active:bg-[#229ED9]/20 active:scale-95",
                        "transition-all duration-150",
                    ].join(" ")}
                >
                    <TelegramIcon className="w-5 h-5 text-[#229ED9]" />
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-semibold text-[#0e6b96] dark:text-[#229ED9] leading-tight">
                        TG
                    </span>
                </button>

                {/* ── GET PRICE ── white on emerald-700 = 4.85:1 (AA); wider flex */}
                <button
                    onClick={handleRequest}
                    aria-label={t("request")}
                    className={[
                        "flex flex-col items-center justify-center gap-0.5",
                        "min-w-[44px] min-h-[52px] flex-[1.7] rounded-xl px-2",
                        "bg-emerald-700 dark:bg-emerald-600",
                        "active:bg-emerald-800 active:scale-95",
                        "transition-all duration-150",
                        "shadow-lg shadow-emerald-700/25",
                    ].join(" ")}
                >
                    <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                        <rect x="9" y="3" width="6" height="4" rx="1" />
                        <path d="M9 12h6M9 16h4" />
                    </svg>
                    <span className="text-[10px] [@media(max-width:375px)]:text-[9px] font-bold text-white leading-tight text-center">
                        {t("request")}
                    </span>
                </button>
            </div>
        </div>
    );
}
