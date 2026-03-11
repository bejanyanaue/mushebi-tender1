"use client";

import { useState, useEffect, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import * as Icons from 'lucide-react';
import { trackWhatsAppClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { districtsData } from '@/data/districts';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * TBILISI 'SAFE-PROFITS' PRICING CONFIG
 * These rates are intentionally 20-30% higher than Yandex's base rates
 * to account for high-demand coefficients and guarantee a profit margin.
 * Goal: Quoted price MUST always be >= final Yandex cost.
 */
const PRICING_CONFIG = {
  safetyFactor: 1.30, // 30% safety buffer over base calculation
  moverRate: 25,      // 25 GEL per mover (standard market rate)
};

const VEHICLES = [
  { 
    id: 's', 
    icon: 'Car', 
    basePrice: 20.00,  
    pricePerKm: 1.40,  
    pricePerMin: 0.20,
    maxWeight: "300kg"
  },
  { 
    id: 'm', 
    icon: 'Truck', 
    basePrice: 35.00, 
    pricePerKm: 1.90, 
    pricePerMin: 0.30,
    maxWeight: "700kg"
  },
  { 
    id: 'l', 
    icon: 'Truck', 
    basePrice: 55.00, 
    pricePerKm: 2.40, 
    pricePerMin: 0.40,
    maxWeight: "1.5 Tons"
  },
  { 
    id: 'xl', 
    icon: 'Truck', 
    basePrice: 90.00, 
    pricePerKm: 3.50, 
    pricePerMin: 0.60,
    maxWeight: "3 Tons"
  },
];

export default function CargoCalculator() {
  const t = useTranslations('CargoCalculator');
  const locale = useLocale();
  const [selectedVehicle, setSelectedVehicle] = useState('l');
  const [addressA, setAddressA] = useState('');
  const [addressB, setAddressB] = useState('');
  const [movers, setMovers] = useState(2);
  const [routeInfo, setRouteInfo] = useState<{ distance: number, duration: number } | null>(null);
  const [status, setStatus] = useState<'idle' | 'searching' | 'routing' | 'done' | 'error'>('idle');

  const suggestions = districtsData.map(d => d.name[locale as 'ka' | 'ru' | 'en']);

  // --- Real-time Pricing Logic ---
  const vehicle = VEHICLES.find(v => v.id === selectedVehicle) || VEHICLES[2];
  
  const distanceKM = routeInfo ? routeInfo.distance / 1000 : 0;
  const durationMin = routeInfo ? routeInfo.duration / 60 : 0;
  
  // Calculate raw cost (Base + Road distance + Road time)
  const rawTravelCost = vehicle.basePrice + (distanceKM * vehicle.pricePerKm) + (durationMin * vehicle.pricePerMin);
  
  // Final Price = (Travel Cost * Buffer) + Total Movers Cost
  const finalPrice = Math.round((rawTravelCost * PRICING_CONFIG.safetyFactor) + (movers * PRICING_CONFIG.moverRate));

  const calculateRoute = useCallback(async () => {
    if (!addressA || !addressB) return;
    
    setStatus('searching');
    setRouteInfo(null);
    
    try {
      // 1. Geocode via Nominatim
      const searchQuery = (q: string) => `https://nominatim.openstreetmap.org/search?format=json&q=Tbilisi, ${q}&limit=1`;
      
      const [resA, resB] = await Promise.all([
        fetch(searchQuery(addressA)),
        fetch(searchQuery(addressB))
      ]);
      
      const [dataA, dataB] = await Promise.all([resA.json(), resB.json()]);
      
      if (dataA[0] && dataB[0]) {
        setStatus('routing');
        // 2. Fetch driving path via OSRM
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${dataA[0].lon},${dataA[0].lat};${dataB[0].lon},${dataB[0].lat}?overview=false`;
        const routeRes = await fetch(osrmUrl);
        const routeData = await routeRes.json();
        
        if (routeData.routes && routeData.routes[0]) {
          setRouteInfo({
            distance: routeData.routes[0].distance,
            duration: routeData.routes[0].duration
          });
          setStatus('done');
        } else {
          setStatus('error');
        }
      } else {
        setStatus('error');
      }
    } catch (err) {
      console.error("Pricing Engine Error:", err);
      setStatus('error');
    }
  }, [addressA, addressB]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (addressA.trim().length > 3 && addressB.trim().length > 3) {
        calculateRoute();
      }
    }, 1500); 
    return () => clearTimeout(timer);
  }, [addressA, addressB, calculateRoute]);

  const handleWhatsApp = () => {
    trackWhatsAppClick('calculator');
    const vehicleName = t(`vehicle_${selectedVehicle}`);
    
    const message = encodeURIComponent(
      `Здравствуйте! Калькулятор на сайте Mushebi.ge посчитал заказ:\n\n` +
      `📦 Тариф: ${vehicleName}\n` +
      `🅰️ Из: ${addressA}\n` +
      `🅱️ В: ${addressB}\n` +
      `💪 Грузчики: ${movers} чел.\n\n` +
      `📏 Расстояние: ${distanceKM.toFixed(1)} км\n` +
      `⏳ Время: ~${Math.round(durationMin)} мин.\n` +
      `💰 РАСЧЕТНАЯ ЦЕНА: ${finalPrice} GEL\n\n` +
      `Свяжитесь для финального подтверждения!`
    );
    
    window.open(`https://wa.me/995599994875?text=${message}`, '_blank');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-6 md:p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white/50 relative overflow-hidden ring-1 ring-slate-900/5"
    >
      <div className="flex flex-col gap-8">
        
        {/* Step 1: Vehicle selection */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
             <h2 className="text-2xl font-[900] text-slate-900 tracking-tight">{t('title')}</h2>
             <p className="text-slate-500 text-sm font-medium">{t('subtitle')}</p>
          </div>
          
          <div className="flex bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/50 w-fit backdrop-blur-sm">
            {VEHICLES.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedVehicle(v.id)}
                className={cn(
                  "px-5 py-2.5 rounded-xl transition-all flex flex-col items-center gap-1 relative",
                  selectedVehicle === v.id 
                    ? "bg-white text-emerald-600 shadow-sm font-bold scale-105 ring-1 ring-emerald-500/10" 
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {selectedVehicle === v.id && (
                  <motion.div 
                     layoutId="vehicle-active" 
                     className="absolute inset-0 bg-white rounded-xl -z-10 shadow-sm"
                  />
                )}
                {v.id === 's' ? <Icons.Car size={18} /> : <Icons.Truck size={18} />}
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-black uppercase tracking-widest leading-tight">{v.id}</span>
                  <span className="text-[8px] opacity-70 font-bold">{v.maxWeight}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Form Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none bg-white rounded-lg flex items-center justify-center border border-slate-200 group-focus-within:border-emerald-500 transition-colors shadow-sm">
                <Icons.MapPin size={16} className="text-slate-400 group-focus-within:text-emerald-500" />
              </div>
              <input 
                list="districts-list"
                value={addressA}
                onChange={(e) => setAddressA(e.target.value)}
                placeholder={t('address_from')}
                className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl py-4 pl-14 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-emerald-500 transition-all font-bold"
              />
            </div>

            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none bg-white rounded-lg flex items-center justify-center border border-slate-200 group-focus-within:border-teal-500 transition-colors shadow-sm">
                <Icons.Navigation size={16} className="text-slate-400 group-focus-within:text-teal-500" />
              </div>
              <input 
                list="districts-list"
                value={addressB}
                onChange={(e) => setAddressB(e.target.value)}
                placeholder={t('address_to')}
                className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl py-4 pl-14 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-500/5 focus:border-teal-500 transition-all font-bold"
              />
            </div>

            <datalist id="districts-list">
              {suggestions.map(s => <option key={s} value={s} />)}
            </datalist>

            <div className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white shadow-sm rounded-xl flex items-center justify-center border border-slate-200">
                  <Icons.Users className="text-slate-400" size={20} />
                </div>
                <div>
                  <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('movers_count')}</span>
                  <span className="text-sm font-bold text-slate-700">{movers} {locale === 'ru' ? 'чел.' : locale === 'ka' ? 'კაცი' : 'pers.'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-1 rounded-xl shadow-sm border border-slate-200">
                <button 
                  onClick={() => setMovers(Math.max(0, movers - 1))}
                  className="w-10 h-10 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition active:scale-90"
                >
                  <Icons.Minus size={18} />
                </button>
                <button 
                  onClick={() => setMovers(movers + 1)}
                  className="w-10 h-10 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition active:scale-90"
                >
                  <Icons.Plus size={18} />
                </button>
              </div>
            </div>

            {/* Visual Route Indicator (New Segmented Track) */}
            <div className="px-2 py-4 flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <div className="flex-1 h-0.5 bg-slate-100 rounded-full overflow-hidden relative">
                 <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: status === 'done' ? '100%' : status === 'routing' ? '60%' : '0%' }}
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-teal-500"
                 />
              </div>
              <div className={cn(
                "w-2 h-2 rounded-full border-2 transition-colors duration-500",
                status === 'done' ? "bg-teal-500 border-teal-500" : "bg-white border-slate-200"
              )} />
            </div>
          </div>

          <div className="lg:col-span-5 h-full">
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white h-full relative overflow-hidden flex flex-col justify-between shadow-2xl">
              
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full -mr-16 -mt-16 blur-3xl" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-500/10 rounded-full -ml-12 -mb-12 blur-2xl" />

              <div className="relative z-10">
                <div className="flex items-center gap-2 text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] mb-4">
                  <motion.span 
                    animate={ (status === 'searching' || status === 'routing') ? { scale: [1, 1.2, 1], opacity: [1, 0.5, 1] } : {} }
                    transition={{ repeat: Infinity, duration: 2 }}
                    className={cn(
                      "w-2 h-2 rounded-full",
                      status === 'done' ? "bg-emerald-500" : status === 'error' ? "bg-red-500" : "bg-emerald-400"
                    )} 
                  />
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={status}
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 5 }}
                    >
                      {status === 'searching' ? t('status_searching') : 
                       status === 'routing' ? t('status_routing') : 
                       status === 'error' ? t('status_error') : t('status_done')}
                    </motion.span>
                  </AnimatePresence>
                </div>

                <div className="flex items-baseline gap-2 mt-2 relative">
                  {status === 'done' && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 0.3, scale: 1.2 }}
                      className="absolute inset-0 bg-emerald-500 blur-3xl -z-10 rounded-full"
                    />
                  )}
                  <motion.span 
                    key={finalPrice}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      "text-7xl font-[900] tracking-tighter transition-all duration-700",
                      status === 'done' ? "text-white" : "text-slate-700"
                    )}
                  >
                    {status === 'done' ? finalPrice : '--'}
                  </motion.span>
                  <span className="text-3xl font-black text-emerald-500 tracking-tighter">₾</span>
                </div>
              </div>

              <div className="mt-8 space-y-6 relative z-10">
                <div className="grid grid-cols-2 gap-4 pb-6 border-b border-white/5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  <div className="space-y-1">
                    <span className="opacity-50 flex items-center gap-1.5"><Icons.Footprints size={12} /> {t('label_distance')}</span>
                    <motion.span 
                      animate={status === 'done' ? { opacity: 1 } : { opacity: 0.5 }}
                      className="text-white text-sm block"
                    >
                      {status === 'done' ? `${distanceKM.toFixed(1)} km` : '--'}
                    </motion.span>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="opacity-50 flex items-center justify-end gap-1.5"><Icons.Clock size={12} /> {t('label_duration')}</span>
                    <motion.span 
                      animate={status === 'done' ? { opacity: 1 } : { opacity: 0.5 }}
                      className="text-white text-sm block"
                    >
                      {status === 'done' ? `${Math.round(durationMin)} min` : '--'}
                    </motion.span>
                  </div>
                </div>

                <button
                  onClick={handleWhatsApp}
                  disabled={status !== 'done'}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white py-5 rounded-[1.5rem] font-black text-lg transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_-10px_rgba(16,185,129,0.3)] hover:shadow-[0_25px_50px_-12px_rgba(16,185,129,0.4)] active:scale-95 group/btn"
                >
                  <Icons.MessageSquare size={22} fill="currentColor" />
                  <span>{t('calculate_button')}</span>
                </button>
              </div>

              <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
                <Icons.Truck size={200} strokeWidth={1} />
              </div>
            </div>
            
            <p className="text-[10px] text-slate-400 text-center mt-4 font-medium italic px-6 leading-relaxed">
                * {t('disclaimer')}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
