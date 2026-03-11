"use client";

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import * as Icons from 'lucide-react';
import { trackWhatsAppClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const VEHICLES = [
  { id: 's', icon: 'Car', price: 30 },
  { id: 'm', icon: 'Truck', price: 50 },
  { id: 'l', icon: 'Truck', price: 80 },
  { id: 'xl', icon: 'Truck', price: 120 },
];

export default function CargoCalculator() {
  const t = useTranslations('CargoCalculator');
  const [selectedVehicle, setSelectedVehicle] = useState('l');
  const [addressA, setAddressA] = useState('');
  const [addressB, setAddressB] = useState('');
  const [movers, setMovers] = useState(2);

  // Simple heuristic calculation for "estimate"
  const vehiclePrice = VEHICLES.find(v => v.id === selectedVehicle)?.price || 0;
  const estimatedPrice = vehiclePrice + (movers * 15);

  const handleCalculate = () => {
    trackWhatsAppClick('calculator');
    const vehicleName = t(`vehicle_${selectedVehicle}`);
    
    // Construct WhatsApp message
    const message = encodeURIComponent(
      `Здравствуйте! Хочу заказать переезд.\n\n` +
      `🚗 Транспорт: ${vehicleName}\n` +
      `📍 Откуда: ${addressA || '---'}\n` +
      `🏁 Куда: ${addressB || '---'}\n` +
      `💪 Грузчики: ${movers} чел.\n\n` +
      `💰 Примерная цена: ${estimatedPrice} GEL\n\n` +
      `Посчитайте, пожалуйста, точную стоимость.`
    );
    
    window.open(`https://wa.me/995599994875?text=${message}`, '_blank');
  };

  return (
    <div className="bg-slate-900 rounded-[3rem] p-8 md:p-14 shadow-2xl relative overflow-hidden border border-white/5 ring-1 ring-white/10">
      {/* Background Decorative Elements */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-teal-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      
      <div className="relative z-10 grid lg:grid-cols-2 gap-16 items-center">
        {/* Left Col: Configuration */}
        <div className="space-y-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-black uppercase tracking-wider mb-4 border border-emerald-500/20">
               <Icons.Zap size={12} fill="currentColor" />
               <span>Instant Estimate</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight leading-tight">
                {t('title')}
            </h2>
            <p className="text-slate-400 text-lg font-medium">
                {t('subtitle')}
            </p>
          </div>

          {/* Vehicle Picker */}
          <div className="space-y-5">
            <label className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] ml-1">
                {t('vehicle_size')}
            </label>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
              {VEHICLES.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVehicle(v.id)}
                  className={cn(
                    "flex-shrink-0 w-28 h-28 rounded-3xl border-2 transition-all flex flex-col items-center justify-center gap-3 snap-start",
                    selectedVehicle === v.id 
                      ? "bg-emerald-600 border-emerald-400 text-white shadow-2xl shadow-emerald-500/20 scale-105" 
                      : "bg-slate-800/40 border-slate-700/50 text-slate-400 hover:border-slate-500 hover:bg-slate-800/60"
                  )}
                >
                  {v.id === 's' ? (
                    <Icons.Car size={28} strokeWidth={2.5} />
                  ) : (
                    <Icons.Truck size={28} strokeWidth={2.5} />
                  )}
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-tight text-center px-1",
                    selectedVehicle === v.id ? "text-white" : "text-slate-500"
                  )}>
                    {t(`vehicle_${v.id}`)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Location Inputs */}
          <div className="space-y-4">
            <div className="group relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-slate-800 rounded-2xl flex items-center justify-center border border-slate-700 group-focus-within:border-emerald-500/50 transition-colors">
                  <Icons.MapPin size={18} className="text-emerald-500" />
                </div>
                <input 
                  type="text" 
                  value={addressA}
                  onChange={(e) => setAddressA(e.target.value)}
                  placeholder={t('address_from')}
                  className="w-full bg-slate-800/30 border border-slate-700/50 rounded-2xl py-5 pl-16 pr-6 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:bg-slate-800/50 transition-all font-bold text-lg"
                />
            </div>
            
            <div className="group relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-slate-800 rounded-2xl flex items-center justify-center border border-slate-700 group-focus-within:border-teal-500/50 transition-colors">
                  <Icons.Navigation size={18} className="text-teal-500" />
                </div>
                <input 
                  type="text" 
                  value={addressB}
                  onChange={(e) => setAddressB(e.target.value)}
                  placeholder={t('address_to')}
                  className="w-full bg-slate-800/30 border border-slate-700/50 rounded-2xl py-5 pl-16 pr-6 text-white placeholder-slate-600 focus:outline-none focus:border-teal-500/50 focus:bg-slate-800/50 transition-all font-bold text-lg"
                />
            </div>
          </div>

          {/* Movers Selection */}
          <div className="flex items-center justify-between p-2 bg-slate-800/20 rounded-[2rem] border border-white/5">
            <div className="flex items-center gap-4 ml-4">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                    <Icons.Users className="text-emerald-400" size={20} />
                </div>
                <span className="font-black text-slate-300 uppercase tracking-wider text-xs">{t('movers_count')}</span>
            </div>
            <div className="flex items-center gap-2 p-1 bg-slate-900/50 rounded-[1.75rem]">
              <button 
                onClick={() => setMovers(Math.max(0, movers - 1))}
                className="w-12 h-12 rounded-2xl border border-slate-700 flex items-center justify-center text-white hover:bg-slate-800 transition shadow-lg active:scale-90"
              >
                <Icons.Minus size={18} />
              </button>
              <div className="w-20 text-center flex flex-col">
                  <span className="font-black text-2xl text-emerald-400 leading-none">{movers}</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase mt-1">PERSONS</span>
              </div>
              <button 
                onClick={() => setMovers(movers + 1)}
                className="w-12 h-12 rounded-2xl border border-slate-700 flex items-center justify-center text-white hover:bg-slate-800 transition shadow-lg active:scale-90"
              >
                <Icons.Plus size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Result Display */}
        <div className="relative">
            {/* Visual Card */}
            <div className="bg-gradient-to-br from-slate-800 to-slate-950 rounded-[2.5rem] p-10 border border-white/10 shadow-3xl text-center flex flex-col items-center justify-center min-h-[400px]">
                <div className="w-24 h-24 mb-8 relative">
                    <div className="absolute inset-0 bg-emerald-500 rounded-full blur-[40px] opacity-20 animate-pulse"></div>
                    <div className="relative w-full h-full bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20 shadow-inner">
                        <Icons.CircleDollarSign size={48} className="text-emerald-500" />
                    </div>
                </div>

                <div className="text-slate-400 text-sm font-black uppercase tracking-[0.3em] mb-4">
                    {t('estimated_price', { price: estimatedPrice })}
                </div>

                <div className="flex items-baseline gap-2 mb-8">
                    <span className="text-8xl font-black text-white tracking-tighter">{estimatedPrice}</span>
                    <span className="text-4xl font-black text-emerald-500 tracking-tighter">₾</span>
                </div>

                <p className="text-slate-500 font-medium max-w-[240px] mx-auto text-sm mb-10 leading-relaxed italic">
                    {t('disclaimer')}
                </p>

                <button
                    onClick={handleCalculate}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-6 rounded-[2.25rem] font-black text-xl shadow-2xl shadow-emerald-900/60 hover:scale-[1.03] active:scale-95 transition-all duration-300 flex items-center justify-center gap-4 group relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                    <Icons.MessageSquare size={24} fill="currentColor" />
                    <span>{t('calculate_button')}</span>
                </button>
            </div>

            {/* Floaties */}
            <div className="absolute -top-6 -right-6 w-20 h-20 bg-slate-800 rounded-3xl rotate-12 flex items-center justify-center border border-white/10 shadow-lg md:flex hidden">
                <Icons.Truck size={32} className="text-emerald-500/50" />
            </div>
            <div className="absolute -bottom-6 -left-6 w-16 h-16 bg-slate-800 rounded-2xl -rotate-12 flex items-center justify-center border border-white/10 shadow-lg md:flex hidden">
                <Icons.UserCheck size={24} className="text-teal-500/50" />
            </div>
        </div>
      </div>
    </div>
  );
}
