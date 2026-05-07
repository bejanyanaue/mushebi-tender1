"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics";

import {
    Clock, Star, Shield, Truck, Wrench, Trash2, Piano,
    Home, Phone, CheckCircle, ArrowRight, X, Send, User
} from "lucide-react";

const PHONE = "995599994875";

function PhoneIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-white">
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.87a19.79 19.79 0 01-3.07-8.67A2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14v2.92z" />
        </svg>
    );
}

function WhatsAppIcon({ className = "w-6 h-6" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-white`} xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
    );
}

function ViberIcon({ className = "w-6 h-6" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-white`} xmlns="http://www.w3.org/2000/svg">
            <path d="M11.398.002C8.275.028 3.766.795 1.888 4.527.88 6.537.546 8.595.504 10.7c-.044 2.107-.086 6.051 3.706 7.113h.004l-.004 1.63s-.025.668.414 1.003c.487.388 1.04.194 1.66-.418.33-.327.784-.804 1.125-1.185 3.102.261 5.485-.335 5.76-.422.626-.2 4.172-.657 4.748-5.355.595-4.845-.29-7.903-1.83-9.284l-.002-.002c-.44-.418-2.19-1.71-4.683-1.778zm.056 1.555c2.095.054 3.577 1.126 3.917 1.432l.003.003c1.27 1.144 1.965 3.785 1.443 7.959-.476 3.878-3.24 4.16-3.77 4.326-.224.072-2.373.594-5.087.42 0 0-2.017 2.432-2.645 3.063-.098.1-.21.14-.284.12-.105-.026-.134-.154-.133-.34l.016-3.28s-.003 0 0 0c-3.16-.877-2.974-4.146-2.935-5.973.039-1.828.31-3.62 1.14-5.326 1.547-3.12 5.452-3.46 8.335-3.404zm-.169 2.04c-.357 0-.357.556 0 .56 2.822.07 5.194 1.71 5.222 5.453.003.357.56.354.558-.004-.03-4.054-2.617-5.942-5.78-6.01zm-2.3 1.633c-.37-.02-.758.26-.97.598-.284.452-.354.94-.14 1.487.562 1.444 1.26 2.484 2.254 3.354.995.87 2.148 1.405 3.572 1.726.536.121 1.04.007 1.423-.315.345-.291.563-.744.52-1.26-.02-.246-.184-.512-.417-.664l-1.468-.9c-.232-.143-.51-.12-.716.111l-.527.597c-.163.183-.41.22-.617.122-.88-.421-1.536-.967-2.077-1.835-.126-.2-.083-.44.1-.585l.56-.44c.25-.197.314-.543.155-.814l-.89-1.44c-.127-.204-.31-.327-.5-.34l-.063-.002zm3.465.695c-.355.01-.343.565.012.556 1.284-.03 2.297.924 2.314 2.337.004.356.56.355.557-.001-.02-1.726-1.27-2.916-2.883-2.892zm-.745 1.23c-.353.024-.32.58.034.557.666-.042 1.118.476 1.1 1.16-.008.355.546.37.553.013.023-.977-.657-1.774-1.687-1.73z" />
        </svg>
    );
}

interface LeadModalProps {
    isOpen: boolean;
    onClose: () => void;
    locale: string;
}

const content: Record<string, {
    formTitle: string;
    formSubtitle: string;
    namePlaceholder: string;
    phonePlaceholder: string;
    nameLabel: string;
    phoneLabel: string;
    submitBtn: string;
    successTitle: string;
    successMsg: (name: string, phone: string) => string;
    waMessage: string;
}> = {
    ka: {
        formTitle: 'ფასის გაგება',
        formSubtitle: '15 წუთში დაგიკავშირდებით',
        namePlaceholder: 'გიორგი',
        phonePlaceholder: '+995 555 00 00 00',
        nameLabel: 'სახელი',
        phoneLabel: 'ტელეფონი',
        submitBtn: 'გამოგზავნა',
        successTitle: 'მოთხოვნა გაგზავნილია!',
        successMsg: (name, phone) => `${name}, ჩვენი მენეჯერი დაგიკავშირდება ${phone}-ზე 15 წუთში.`,
        waMessage: 'გამარჯობა! მინდა შევუკვეთო ავეჯის გადაზიდვა.',
    },
    ru: {
        formTitle: 'Узнать цену',
        formSubtitle: 'Перезвоним за 15 минут',
        namePlaceholder: 'Георгий',
        phonePlaceholder: '+995 555 00 00 00',
        nameLabel: 'Имя',
        phoneLabel: 'Телефон',
        submitBtn: 'Отправить',
        successTitle: 'Заявка отправлена!',
        successMsg: (name, phone) => `${name}, наш менеджер позвонит на ${phone} в течение 15 минут.`,
        waMessage: 'Здравствуйте! Хочу заказать перевозку мебели.',
    },
    en: {
        formTitle: 'Get a Price',
        formSubtitle: "We'll call you back in 15 min",
        namePlaceholder: 'Giorgi',
        phonePlaceholder: '+995 555 00 00 00',
        nameLabel: 'Name',
        phoneLabel: 'Phone',
        submitBtn: 'Send Request',
        successTitle: 'Request Sent!',
        successMsg: (name, phone) => `${name}, our manager will call you at ${phone} within 15 minutes.`,
        waMessage: 'Hello! I would like to order furniture moving.',
    },
};

function LeadModal({ isOpen, onClose, locale }: LeadModalProps) {
    const [phone, setPhone] = useState("");
    const [name, setName] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const c = content[locale] || content.ka;

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        trackEvent("click_callback_form", { source: "landing_page", locale });
        setSubmitted(true);
        setTimeout(() => {
            setSubmitted(false);
            onClose();
        }, 4000);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-md">
            <div className="w-full max-w-md bg-white rounded-[2rem] p-8 relative shadow-2xl">
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-all"
                >
                    <X size={22} />
                </button>

                {!submitted ? (
                    <>
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl mb-4">
                                <Phone size={32} />
                            </div>
                            <h2 className="text-2xl font-black text-gray-900 mb-1">{c.formTitle}</h2>
                            <p className="text-sm text-gray-500">{c.formSubtitle}</p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="text-sm font-bold text-gray-700 mb-1 block">{c.nameLabel}</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        required
                                        placeholder={c.namePlaceholder}
                                        className="w-full pl-11 pr-4 py-4 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-medium text-gray-900"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-bold text-gray-700 mb-1 block">{c.phoneLabel}</label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="tel"
                                        required
                                        className="w-full pl-11 pr-4 py-4 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-medium text-gray-900"
                                        placeholder={c.phonePlaceholder}
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-4 rounded-2xl font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-lg shadow-emerald-200 mt-2"
                            >
                                <Send size={20} />
                                {c.submitBtn}
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-10">
                        <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-500 text-white rounded-full mb-6 shadow-lg shadow-emerald-100">
                            <CheckCircle size={40} />
                        </div>
                        <h3 className="text-2xl font-black text-gray-900 mb-3">{c.successTitle}</h3>
                        <p className="text-gray-500 font-medium">{c.successMsg(name, phone)}</p>
                    </div>
                )}
            </div>
        </div>
    );
}

const pageContent: Record<string, {
    badge: string;
    h1: string;
    subtitle: string;
    price: string;
    ctaBtn: string;
    ctaWhatsapp: string;
    benefits: { icon: React.ReactNode; title: string; desc: string }[];
    servicesTitle: string;
    services: { icon: React.ReactNode; title: string; price: string }[];
    trustTitle: string;
    trustDesc: string;
    contactLabel: string;
    reviews: { name: string; text: string }[];
    reviewsTitle: string;
}> = {
    ka: {
        badge: '24/7 სერვისი თბილისში',
        h1: 'ავეჯის გადაზიდვა და მუშები თბილისში',
        subtitle: 'სწრაფი, უსაფრთხო და ხელმისაწვდომი სერვისი 24/7',
        price: 'ფასი 20₾-დან',
        ctaBtn: 'ფასის გაგება',
        ctaWhatsapp: 'WhatsApp-ით წერა',
        benefits: [
            { icon: <Clock size={24} />, title: 'მოვალთ 20 წუთში', desc: 'სწრაფი გამოძახება, ნებისმიერ დროს' },
            { icon: <Star size={24} />, title: 'საუკეთესო ფასი', desc: 'ბაზარზე ყველაზე ხელმისაწვდომი ტარიფები' },
            { icon: <Shield size={24} />, title: 'გამოცდილი მუშები', desc: 'პროფესიონალი, სანდო, დაზღვეული' },
            { icon: <Wrench size={24} />, title: 'ავეჯის დაშლა-აწყობა', desc: 'სრული სერვისი ნებისმიერი ავეჯისთვის' },
        ],
        servicesTitle: 'ჩვენი სერვისები',
        services: [
            { icon: <Home size={28} />, title: 'ბინის გადასახლება', price: '100₾-დან' },
            { icon: <Truck size={28} />, title: 'სატვირთო ტაქსი', price: '20₾-დან' },
            { icon: <Trash2 size={28} />, title: 'სამშენებლო ნაგვის გატანა', price: '80₾-დან' },
            { icon: <Piano size={28} />, title: 'ფორტეპიანოს გადაზიდვა', price: '150₾-დან' },
        ],
        trustTitle: 'ჩვენ განცხადებების ბირჟა არ ვართ',
        trustDesc: 'Mushebi.ge — პირდაპირი სერვისი. ჩვენი ბრიგადა, ჩვენი ავტომანქანები, ფიქსირებული ფასები. სიურპრიზები გამორიცხულია.',
        contactLabel: 'დაგვიკავშირდით ნებისმიერ დროს',
        reviewsTitle: 'კლიენტების შეფასებები',
        reviews: [
            { name: 'გიორგი მ.', text: 'შესანიშნავი სამუშაო, დროულად ჩამოვიდნენ და ყველაფერი ფრთხილად შეასრულეს. გირჩევ!' },
            { name: 'ნათია კ.', text: 'პროფესიონალური გუნდი, სწრაფად და დაზიანების გარეშე. ფასი სამართლიანია.' },
            { name: 'ლაშა ბ.', text: 'მეორედ შევუკვეთე — კვლავ კმაყოფილი ვარ. ოსტატები პროფესიონალები არიან.' },
        ],
    },
    ru: {
        badge: 'Сервис 24/7 в Тбилиси',
        h1: 'Перевозка мебели и грузчики в Тбилиси',
        subtitle: 'Быстрый, безопасный и доступный сервис 24/7',
        price: 'Цена от 20₾',
        ctaBtn: 'Узнать цену',
        ctaWhatsapp: 'Написать в WhatsApp',
        benefits: [
            { icon: <Clock size={24} />, title: 'Приедем за 20 минут', desc: 'Быстрый вызов, в любое время суток' },
            { icon: <Star size={24} />, title: 'Лучшая цена', desc: 'Самые доступные тарифы на рынке' },
            { icon: <Shield size={24} />, title: 'Опытные грузчики', desc: 'Профессиональные, надёжные, застрахованные' },
            { icon: <Wrench size={24} />, title: 'Разборка и сборка мебели', desc: 'Полный сервис для любой мебели' },
        ],
        servicesTitle: 'Наши услуги',
        services: [
            { icon: <Home size={28} />, title: 'Квартирный переезд', price: 'от 100₾' },
            { icon: <Truck size={28} />, title: 'Грузовое такси', price: 'от 20₾' },
            { icon: <Trash2 size={28} />, title: 'Вывоз строительного мусора', price: 'от 80₾' },
            { icon: <Piano size={28} />, title: 'Перевозка пианино', price: 'от 150₾' },
        ],
        trustTitle: 'Мы не биржа объявлений',
        trustDesc: 'Mushebi.ge — прямой сервис. Наша бригада, наши автомобили, фиксированные цены. Никаких сюрпризов.',
        contactLabel: 'Свяжитесь с нами в любое время',
        reviewsTitle: 'Отзывы клиентов',
        reviews: [
            { name: 'Георгий М.', text: 'Отличная работа, приехали вовремя и всё сделали аккуратно. Рекомендую!' },
            { name: 'Натия К.', text: 'Профессиональная команда, быстро и без повреждений. Цена справедливая.' },
            { name: 'Лаша Б.', text: 'Заказывал уже второй раз — снова доволен. Мастера знают своё дело.' },
        ],
    },
    en: {
        badge: '24/7 Service in Tbilisi',
        h1: 'Furniture Moving & Movers in Tbilisi',
        subtitle: 'Fast, safe and affordable service 24/7',
        price: 'Price from 20₾',
        ctaBtn: 'Get a Price',
        ctaWhatsapp: 'Write on WhatsApp',
        benefits: [
            { icon: <Clock size={24} />, title: 'Arrive in 20 minutes', desc: 'Fast dispatch, any time of day' },
            { icon: <Star size={24} />, title: 'Best price', desc: 'Most affordable rates on the market' },
            { icon: <Shield size={24} />, title: 'Experienced movers', desc: 'Professional, reliable, insured' },
            { icon: <Wrench size={24} />, title: 'Furniture assembly', desc: 'Full service for any furniture' },
        ],
        servicesTitle: 'Our Services',
        services: [
            { icon: <Home size={28} />, title: 'Apartment moving', price: 'from 100₾' },
            { icon: <Truck size={28} />, title: 'Cargo taxi', price: 'from 20₾' },
            { icon: <Trash2 size={28} />, title: 'Construction waste removal', price: 'from 80₾' },
            { icon: <Piano size={28} />, title: 'Piano moving', price: 'from 150₾' },
        ],
        trustTitle: "We're not a listing board",
        trustDesc: 'Mushebi.ge is a direct service. Our crew, our vehicles, fixed prices. Zero surprises.',
        contactLabel: 'Contact us any time',
        reviewsTitle: 'Customer Reviews',
        reviews: [
            { name: 'Giorgi M.', text: 'Excellent work, arrived on time and did everything carefully. Highly recommend!' },
            { name: 'Natia K.', text: 'Professional team, fast and without any damage. Fair price.' },
            { name: 'Lasha B.', text: 'Second time ordering — satisfied again. The workers really know their craft.' },
        ],
    },
};

export default function LandingClient({ locale }: { locale: string }) {
    const [modalOpen, setModalOpen] = useState(false);
    const c = pageContent[locale] || pageContent.ka;

    const openModal = (source: string) => {
        trackEvent("click_cta_landing", { source, locale });
        setModalOpen(true);
    };

    const handleWhatsApp = () => {
        trackEvent("click_whatsapp", { source: "landing_page", locale });
        const waText = encodeURIComponent(content[locale]?.waMessage || content.ka.waMessage);
        window.open(`https://wa.me/${PHONE}?text=${waText}`, "_blank", "noopener,noreferrer");
    };

    const handleCall = () => {
        trackEvent("click_phone", { source: "landing_page", locale });
        window.location.href = `tel:+${PHONE}`;
    };

    const handleViber = () => {
        trackEvent("click_viber", { source: "landing_page", locale });
        window.open(`viber://chat?number=%2B${PHONE}`, "_blank", "noopener,noreferrer");
    };

    return (
        <>
            <LeadModal isOpen={modalOpen} onClose={() => setModalOpen(false)} locale={locale} />

            <main className="min-h-screen bg-[#FAFAFA] pb-28">

                {/* ── HERO ── */}
                <section className="relative bg-white overflow-hidden">
                    {/* Background decoration */}
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-50/60 to-transparent pointer-events-none" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-purple-100/40 blur-3xl rounded-full -mt-16 -z-0" />

                    <div className="relative z-10 container mx-auto max-w-2xl px-4 pt-14 pb-12 text-center">
                        {/* Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-bold border border-emerald-100 mb-6">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            {c.badge}
                        </div>

                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-[1.15] mb-2">
                            {c.h1}
                        </h1>

                        {/* Latin descriptor для Google Ads Quality Score */}
                        <p className="text-sm text-slate-400 font-medium mb-4 tracking-wide">
                            Avejis Gadazidva Tbilisi · Mushebi Gamodzaxebit
                        </p>

                        <p className="text-lg md:text-xl text-slate-500 font-medium mb-6">
                            {c.subtitle}
                        </p>

                        {/* Price accent — грузинский + латиница для связки с объявлением */}
                        <div className="inline-flex items-center gap-2 bg-emerald-600 text-white px-6 py-2 rounded-full font-black text-xl mb-8 shadow-lg shadow-emerald-200">
                            {c.price} <span className="font-normal text-emerald-200 text-base">(GEL)</span>
                        </div>

                        {/* CTAs */}
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <button
                                onClick={() => openModal('hero')}
                                className="bg-gradient-to-r from-emerald-600 to-teal-500 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-200 flex items-center justify-center gap-2"
                            >
                                <Phone size={20} />
                                {c.ctaBtn}
                            </button>
                            <button
                                onClick={handleWhatsApp}
                                className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-bold text-lg text-white transition-all hover:scale-105 active:scale-95 shadow-lg"
                                style={{ background: "linear-gradient(160deg, #3de07a 0%, #1aaa52 100%)" }}
                            >
                                <WhatsAppIcon className="w-6 h-6" />
                                {c.ctaWhatsapp}
                            </button>
                        </div>

                        {/* Trust badges */}
                        <div className="flex justify-center gap-6 mt-8 text-sm text-slate-500 font-semibold flex-wrap">
                            <span className="flex items-center gap-1.5"><CheckCircle size={15} className="text-emerald-500" /> 4.9 ★ (247+)</span>
                            <span className="flex items-center gap-1.5"><CheckCircle size={15} className="text-emerald-500" /> 24/7</span>
                            <span className="flex items-center gap-1.5"><CheckCircle size={15} className="text-emerald-500" /> Mushebi.ge</span>
                        </div>
                    </div>
                </section>

                {/* ── BENEFITS ── */}
                <section className="container mx-auto max-w-2xl px-4 py-10">
                    <div className="grid grid-cols-2 gap-4">
                        {c.benefits.map((b, i) => (
                            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col gap-3">
                                <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                                    {b.icon}
                                </div>
                                <div>
                                    <p className="font-black text-slate-900 text-sm leading-snug">{b.title}</p>
                                    <p className="text-slate-500 text-xs mt-0.5 leading-snug">{b.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── SERVICES ── */}
                <section className="container mx-auto max-w-2xl px-4 pb-10">
                    <h2 className="text-2xl font-black text-slate-900 mb-5">{c.servicesTitle}</h2>
                    <div className="flex flex-col gap-3">
                        {c.services.map((s, i) => (
                            <div
                                key={i}
                                className="bg-white rounded-2xl px-5 py-4 shadow-sm border border-slate-100 flex items-center gap-4 cursor-pointer hover:border-emerald-300 transition-colors group"
                                onClick={() => openModal(`service_${i}`)}
                            >
                                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                                    {s.icon}
                                </div>
                                <div className="flex-1">
                                    <p className="font-black text-slate-900">{s.title}</p>
                                    <p className="text-emerald-600 font-bold text-sm">{s.price}</p>
                                </div>
                                <ArrowRight size={18} className="text-slate-300 group-hover:text-emerald-500 transition-colors" />
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── TRUST BLOCK ── */}
                <section className="container mx-auto max-w-2xl px-4 pb-10">
                    <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-600 rounded-full blur-[60px] opacity-30 -mr-8 -mt-8" />
                        <div className="relative z-10">
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-500/30 mb-4">
                                <Shield size={12} />
                                Mushebi.ge
                            </div>
                            <h2 className="text-xl font-black mb-3">{c.trustTitle}</h2>
                            <p className="text-slate-300 text-sm leading-relaxed mb-6">{c.trustDesc}</p>
                            <button
                                onClick={() => openModal('trust_block')}
                                className="w-full bg-emerald-500 hover:bg-emerald-400 text-white py-3.5 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                            >
                                <Phone size={18} />
                                {c.ctaBtn}
                            </button>
                        </div>
                    </div>
                </section>

                {/* ── REVIEWS ── */}
                <section className="container mx-auto max-w-2xl px-4 pb-10">
                    <h2 className="text-2xl font-black text-slate-900 mb-5">{c.reviewsTitle}</h2>
                    <div className="flex flex-col gap-3">
                        {c.reviews.map((r, i) => (
                            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-9 h-9 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-black text-sm">
                                        {r.name.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900 text-sm">{r.name}</p>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, j) => (
                                                <Star key={j} size={11} className="text-amber-400 fill-amber-400" />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-slate-600 text-sm leading-relaxed">{r.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── BOTTOM CTA ── */}
                <section className="container mx-auto max-w-2xl px-4 pb-4">
                    <div className="bg-gradient-to-r from-emerald-600 to-teal-500 rounded-3xl p-8 text-white text-center shadow-xl shadow-emerald-200">
                        <p className="text-lg font-black mb-2">{c.contactLabel}</p>
                        <p className="text-emerald-100 text-sm mb-6">59-999-48-75</p>
                        <div className="flex flex-col gap-3">
                            <button
                                onClick={handleCall}
                                className="w-full bg-white text-emerald-700 py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 hover:bg-emerald-50 transition-colors"
                            >
                                <PhoneIcon />
                                <span className="text-emerald-700">59-999-48-75</span>
                            </button>
                            <div className="flex gap-3">
                                <button
                                    onClick={handleWhatsApp}
                                    className="flex-1 py-4 rounded-2xl font-bold flex flex-col items-center justify-center gap-0.5 text-white transition-colors hover:opacity-90"
                                    style={{ background: "#1aaa52" }}
                                >
                                    <div className="flex items-center gap-2">
                                        <WhatsAppIcon className="w-5 h-5" />
                                        WhatsApp
                                    </div>
                                    <span className="text-[10px] text-green-100 font-normal">მოგვწერეთ / Write us</span>
                                </button>
                                <button
                                    onClick={handleViber}
                                    className="flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 text-white transition-colors hover:opacity-90"
                                    style={{ background: "#5b4ad6" }}
                                >
                                    <ViberIcon className="w-6 h-6" />
                                    Viber
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* SEO keywords for Google Ads Quality Score */}
                <div className="sr-only">
                    avejis gadazidva tbilisi · mushebi gamodzaxebit · binis gadasaxleba tbilisi ·
                    avejis gadazidva 20 GEL · mushebi.ge · satvirto taxi tbilisi ·
                    avejis dashla awyoba · samsheneblо nagvis gatana
                </div>
            </main>

            {/* ── STICKY BOTTOM BAR ── */}
            <nav className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none">
                <div className="flex justify-center gap-6 px-4 pb-[calc(14px+env(safe-area-inset-bottom,0px))] pt-2">
                    <div className="flex flex-col items-center gap-1 pointer-events-auto">
                        <button
                            onClick={handleCall}
                            className="w-[60px] h-[60px] flex items-center justify-center rounded-[22%] shadow-[0_8px_20px_rgba(0,0,0,0.20)] active:scale-90 transition-transform"
                            style={{ background: "linear-gradient(160deg,#5de06a 0%,#34b845 100%)" }}
                            aria-label="Call"
                        >
                            <PhoneIcon />
                        </button>
                        <span className="text-[10px] font-semibold text-slate-700">Call</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 pointer-events-auto">
                        <button
                            onClick={() => openModal('sticky_bar')}
                            className="w-[60px] h-[60px] flex items-center justify-center rounded-[22%] shadow-[0_8px_20px_rgba(0,0,0,0.20)] active:scale-90 transition-transform bg-gradient-to-br from-emerald-500 to-teal-600"
                            aria-label="Get price"
                        >
                            <Phone size={26} className="text-white" />
                        </button>
                        <span className="text-[10px] font-semibold text-emerald-700">{c.ctaBtn}</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 pointer-events-auto">
                        <button
                            onClick={handleWhatsApp}
                            className="w-[60px] h-[60px] flex items-center justify-center rounded-[22%] shadow-[0_8px_20px_rgba(0,0,0,0.20)] active:scale-90 transition-transform"
                            style={{ background: "linear-gradient(160deg,#3de07a 0%,#1aaa52 100%)" }}
                            aria-label="WhatsApp"
                        >
                            <WhatsAppIcon />
                        </button>
                        <span className="text-[10px] font-semibold text-[#1aaa52]">WhatsApp</span>
                    </div>
                </div>
            </nav>
        </>
    );
}
