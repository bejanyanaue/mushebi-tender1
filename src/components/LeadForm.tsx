"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { X, Send, Phone, User, MessageSquare } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export default function LeadForm({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const t = useTranslations("ServicePage");
    const [phone, setPhone] = useState("");
    const [name, setName] = useState("");
    const [submitted, setSubmitted] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        trackEvent("generate_lead", { method: "form", source: "lead_form" });
        setSubmitted(true);
        setTimeout(() => {
            setSubmitted(false);
            onClose();
        }, 4000);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-md animate-in fade-in duration-300">
            <div className="w-full max-w-lg bg-white rounded-[2.5rem] p-8 md:p-12 relative shadow-2xl animate-in zoom-in slide-in-from-bottom-8 duration-500">
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-all"
                >
                    <X size={24} />
                </button>

                {!submitted ? (
                    <>
                        <div className="text-center mb-10">
                            <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 text-emerald-600 rounded-3xl mb-6">
                                <Phone size={40} />
                            </div>
                            <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Request Service</h2>
                            <p className="text-xs text-gray-500 mt-4 text-center">
                                We&apos;ll call you back within 15 minutes.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 ml-1">Your Name</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                    <input
                                        type="text"
                                        required
                                        placeholder="Giorgi"
                                        className="w-full pl-12 pr-4 py-4 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all shadow-inner font-medium text-gray-900"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 ml-1">Phone Number</label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                    <input
                                        type="tel"
                                        required
                                        className="w-full pl-12 pr-4 py-4 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all shadow-inner font-medium text-gray-900 font-mono"
                                        placeholder="+995 555 00 00 00"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-bold text-lg hover:bg-emerald-700 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-200"
                            >
                                <Send size={22} />
                                Send Request
                            </button>

                            <p className="text-center text-xs text-gray-400 font-medium px-4">
                                By clicking send, you agree to our Terms of Service and Privacy Policy.
                            </p>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-12">
                        <div className="inline-flex items-center justify-center w-24 h-24 bg-emerald-500 text-white rounded-full mb-8 animate-bounce-subtle shadow-xl shadow-emerald-100">
                            <Send size={48} className="rotate-12" />
                        </div>
                        <h3 className="text-3xl font-extrabold text-gray-900 mb-4">Request Sent!</h3>
                        <p className="text-gray-500 font-medium px-8 text-lg">
                            Awesome, {name}! Our manager will call you at <span className="text-emerald-600 font-bold">{phone}</span> within 5 minutes.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
