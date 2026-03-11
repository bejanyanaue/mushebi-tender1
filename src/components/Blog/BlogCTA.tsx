"use client";

import { CheckCircle2, Truck, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function BlogCTA({ locale }: { locale: string }) {
    // Note: Direct WhatsApp integration for instant lead conversion
    
    // Simple mapping for content since next-intl hooks need to be in the right context
    const content = {
        ka: {
            title: "გჭირდებათ დახმარება?",
            description: "ნუ გადადებთ საქმეს ხვალისთვის. ჩვენი პროფესიონალები მზად არიან დაგეხმარონ დღესვე.",
            button: "შეუკვეთეთ სერვისი",
            benefits: ["სწრაფი გამოძახება", "გამოცდილი მუშები", "საუკეთესო ფასი"]
        },
        ru: {
            title: "Нужна помощь прямо сейчас?",
            description: "Не тратьте время и силы. Наши мастера и грузчики возьмут всю тяжелую работу на себя.",
            button: "Заказать сервис",
            benefits: ["Быстрый выезд 24/7", "Проверенные мастера", "Фиксированные цены"]
        },
        en: {
            title: "Need help right now?",
            description: "Don't waste your time and effort. Our professionals are ready to handle the heavy lifting for you.",
            button: "Order Service",
            benefits: ["Fast arrival 24/7", "Verified Masters", "Fixed Pricing"]
        }
    };

    const c = content[locale as 'ka' | 'ru' | 'en'] || content.en;

    return (
        <section className="mt-16 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 rounded-[3rem] p-8 md:p-12 relative overflow-hidden shadow-2xl border border-emerald-500/20">
            {/* Background pattern */}
            <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
                <Truck size={240} className="rotate-12 text-emerald-400" />
            </div>
            
            <div className="relative z-10 max-w-2xl">
                <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-full border border-emerald-500/20 mb-6 font-bold text-sm tracking-wide uppercase">
                    <Sparkles size={16} /> 100% Guaranteed Quality
                </div>
                
                <h2 className="text-3xl md:text-5xl font-black text-white mb-6 leading-tight">
                    {c.title}
                </h2>
                
                <p className="text-emerald-100/70 text-lg md:text-xl font-medium mb-10 leading-relaxed">
                    {c.description}
                </p>
                
                <div className="grid md:grid-cols-3 gap-4 mb-10">
                    {c.benefits.map((benefit, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-white font-bold bg-white/5 px-4 py-3 rounded-2xl border border-white/5">
                            <CheckCircle2 size={18} className="text-emerald-400" />
                            <span className="text-sm">{benefit}</span>
                        </div>
                    ))}
                </div>
                
                <a
                    href="https://wa.me/995599994875?text=Hello,%20I%20need%20service%20help"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-4 bg-[#25D366] text-white px-10 py-5 rounded-2xl font-black text-xl hover:bg-[#1faa50] hover:scale-[1.03] active:scale-[0.97] transition-all shadow-xl shadow-emerald-500/20 group"
                >
                    {c.button}
                    <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                </a>
            </div>
        </section>
    );
}
