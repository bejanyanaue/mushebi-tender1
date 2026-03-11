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
    <div className="bg-slate-900 rounded-[2.5rem] p-6 md:p-10 shadow-2xl relative overflow-hidden border border-white/5 ring-1 ring-white/10">
      {/* Background Decorative Elements */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      
      <div className="relative z-10 grid lg:grid-cols-2 gap-8 lg:gap-12 items-start text-left">
        {/* Left Col: Configuration */}
        <div className="space-y-6 md:space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-wider mb-3 border border-emerald-500/20">
               <Icons.Zap size={10} fill="currentColor" />
               <span>Instant Estimate</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-2 tracking-tight">
                {t('title')}
            </h2>
            <p className="text-slate-400 text-sm md:text-base font-medium">
                {t('subtitle')}
            </p>
          </div>

          {/* Vehicle Picker */}
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">
                {t('vehicle_size')}
            </label>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x">
              {VEHICLES.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVehicle(v.id)}
                  className={cn(
                    "flex-shrink-0 w-22 h-22 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 snap-start",
                    selectedVehicle === v.id 
                      ? "bg-emerald-600 border-emerald-400 text-white shadow-xl shadow-emerald-500/20 scale-105" 
                      : "bg-slate-800/40 border-slate-700/50 text-slate-400 hover:border-slate-500 hover:bg-slate-800/60"
                  )}
                >
                  {v.id === 's' ? (
                    <Icons.Car size={24} strokeWidth={2.5} />
                  ) : (
                    <Icons.Truck size={24} strokeWidth={2.5} />
                  )}
                  <span className={cn(
                    "text-[9px] font-black uppercase tracking-tight text-center px-1",
                    selectedVehicle === v.id ? "text-white" : "text-slate-500"
                  )}>
                    {t(`vehicle_${v.id}`)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Location Inputs */}
          <div className="grid md:grid-cols-2 gap-3">
            <div className="group relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700 group-focus-within:border-emerald-500/50 transition-colors">
                  <Icons.MapPin size={14} className="text-emerald-500" />
                </div>
                <input 
                  type="text" 
                  value={addressA}
                  onChange={(e) => setAddressA(e.target.value)}
                  placeholder={t('address_from')}
                  className="w-full bg-slate-800/30 border border-slate-700/50 rounded-xl py-3.5 pl-14 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:bg-slate-800/50 transition-all font-bold text-sm"
                />
            </div>
            
            <div className="group relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700 group-focus-within:border-teal-500/50 transition-colors">
                  <Icons.Navigation size={14} className="text-teal-500" />
                </div>
                <input 
                  type="text" 
                  value={addressB}
                  onChange={(e) => setAddressB(e.target.value)}
                  placeholder={t('address_to')}
                  className="w-full bg-slate-800/30 border border-slate-700/50 rounded-xl py-3.5 pl-14 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-teal-500/50 focus:bg-slate-800/50 transition-all font-bold text-sm"
                />
            </div>
          </div>

          {/* Movers Selection */}
          <div className="flex items-center justify-between p-1.5 bg-slate-800/20 rounded-2xl border border-white/5 max-w-sm">
            <div className="flex items-center gap-3 ml-3">
                <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                    <Icons.Users className="text-emerald-400" size={16} />
                </div>
                <span className="font-black text-slate-300 uppercase tracking-wider text-[10px]">{t('movers_count')}</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setMovers(Math.max(0, movers - 1))}
                className="w-10 h-10 rounded-xl border border-slate-700 flex items-center justify-center text-white hover:bg-slate-800 transition active:scale-90"
              >
                <Icons.Minus size={14} />
              </button>
              <div className="w-14 text-center flex flex-col">
                  <span className="font-black text-lg text-emerald-400 leading-none">{movers}</span>
                  <span className="text-[8px] text-slate-500 font-bold uppercase mt-1">
                    {movers === 1 ? 'Person' : 'Persons'}
                  </span>
              </div>
              <button 
                onClick={() => setMovers(movers + 1)}
                className="w-10 h-10 rounded-xl border border-slate-700 flex items-center justify-center text-white hover:bg-slate-800 transition active:scale-90"
              >
                <Icons.Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Result Display */}
        <div className="relative h-full">
            {/* Visual Card */}
            <div className="bg-gradient-to-br from-slate-800/50 to-slate-950/50 rounded-[2rem] p-8 border border-white/5 shadow-xl text-center flex flex-col items-center justify-center lg:min-h-[380px]">
                <div className="w-16 h-16 mb-6 relative">
                    <div className="absolute inset-0 bg-emerald-500 rounded-full blur-[30px] opacity-20"></div>
                    <div className="relative w-full h-full bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20 shadow-inner text-emerald-500">
                        <Icons.CircleDollarSign size={32} />
                    </div>
                </div>

                <div className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
                    {t('estimated_price', { price: estimatedPrice })}
                </div>

                <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-6xl font-black text-white tracking-tighter">{estimatedPrice}</span>
                    <span className="text-2xl font-black text-emerald-500 tracking-tighter">₾</span>
                </div>

                <p className="text-slate-500 font-medium max-w-[200px] mx-auto text-[11px] mb-8 italic">
                    {t('disclaimer')}
                </p>

                <button
                    onClick={handleCalculate}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-4 rounded-2xl font-black text-base shadow-xl shadow-emerald-900/40 hover:scale-[1.02] active:scale-98 transition-all duration-300 flex items-center justify-center gap-3 group relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                    <Icons.MessageSquare size={20} fill="currentColor" />
                    <span>{t('calculate_button')}</span>
                </button>
            </div>

            {/* Floaties */}
            <div className="absolute -top-4 -right-4 w-14 h-14 bg-slate-800 rounded-2xl rotate-12 flex items-center justify-center border border-white/10 shadow-lg lg:flex hidden">
                <Icons.Truck size={24} className="text-emerald-500/30" />
            </div>
        </div>
      </div>
    </div>
  );
}
