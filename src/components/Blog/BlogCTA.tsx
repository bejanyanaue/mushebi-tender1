"use client";

import { useState } from 'react';
import { Send, CheckCircle2, Truck, Wrench, Sparkles } from 'lucide-react';
import LeadForm from '../LeadForm';
import { useTranslations } from 'next-intl';

export default function BlogCTA({ locale }: { locale: string }) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    // Note: In a real app, we might pass the service title to the LeadForm
    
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
                
                <button
                    onClick={() => setIsFormOpen(true)}
                    className="inline-flex items-center gap-4 bg-emerald-500 text-slate-900 px-10 py-5 rounded-2xl font-black text-xl hover:bg-emerald-400 hover:scale-[1.03] active:scale-[0.97] transition-all shadow-xl shadow-emerald-500/20 group"
                >
                    {c.button}
                    <Send size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </button>
            </div>
            
            <LeadForm isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} />
        </section>
    );
}
