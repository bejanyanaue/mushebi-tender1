"use client";

import { useState, useEffect, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import * as Icons from 'lucide-react';
import { trackWhatsAppClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { districtsData } from '@/data/districts';

/**
 * TBILISI YANDEX-BASED PRICING CONFIG (Calibrated)
 * Rates for the "Cargo" class in Tbilisi as of early 2026.
 * Using Base + KM + MIN + Movers + Service Markup.
 */
const PRICING_CONFIG = {
  markup: 1.15, // 15% profit margin for the platform
  moverRate: 20, // 20 GEL per mover
};

const VEHICLES = [
  { 
    id: 's', 
    icon: 'Car', 
    basePrice: 15.00,  // Minimum fee (includes first few km/min)
    pricePerKm: 1.10,  // GEL per kilometer
    pricePerMin: 0.15, // GEL per minute (traffic impact)
    maxWeight: "300kg"
  },
  { 
    id: 'm', 
    icon: 'Truck', 
    basePrice: 25.00, 
    pricePerKm: 1.60, 
    pricePerMin: 0.25,
    maxWeight: "700kg"
  },
  { 
    id: 'l', 
    icon: 'Truck', 
    basePrice: 40.00, 
    pricePerKm: 2.10, 
    pricePerMin: 0.35,
    maxWeight: "1.5 Tons"
  },
  { 
    id: 'xl', 
    icon: 'Truck', 
    basePrice: 70.00, 
    pricePerKm: 3.00, 
    pricePerMin: 0.50,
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
  
  // Calculate raw cost
  const rawTravelCost = vehicle.basePrice + (distanceKM * vehicle.pricePerKm) + (durationMin * vehicle.pricePerMin);
  const moversCost = movers * PRICING_CONFIG.moverRate;
  
  // Apply platform markup to the delivery part (as Yandex price + your margin)
  const finalPrice = Math.round((rawTravelCost * PRICING_CONFIG.markup) + moversCost);

  const calculateRoute = useCallback(async () => {
    if (!addressA || !addressB) return;
    
    setStatus('searching');
    setRouteInfo(null);
    
    try {
      // 1. Geocode both addresses via Nominatim (Tbilisi focused)
      const searchQuery = (q: string) => `https://nominatim.openstreetmap.org/search?format=json&q=Tbilisi, ${q}&limit=1`;
      
      const [resA, resB] = await Promise.all([
        fetch(searchQuery(addressA)),
        fetch(searchQuery(addressB))
      ]);
      
      const [dataA, dataB] = await Promise.all([resA.json(), resB.json()]);
      
      if (dataA[0] && dataB[0]) {
        setStatus('routing');
        // 2. Fetch driving distance and duration from OSRM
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
      console.error("Routing Error:", err);
      setStatus('error');
    }
  }, [addressA, addressB]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (addressA.trim().length > 3 && addressB.trim().length > 3) {
        calculateRoute();
      }
    }, 1500); // Debounce to prevent API spam
    return () => clearTimeout(timer);
  }, [addressA, addressB, calculateRoute]);

  const handleWhatsApp = () => {
    trackWhatsAppClick('calculator');
    const vehicleName = t(`vehicle_${selectedVehicle}`);
    const timeText = Math.round(durationMin);
    
    const message = encodeURIComponent(
      `Здравствуйте! У вас на сайте Mushebi.ge посчитал переезд:\n\n` +
      `📦 Тариф: ${vehicleName}\n` +
      `🅰️ Из: ${addressA}\n` +
      `🅱️ В: ${addressB}\n` +
      `💪 Грузчики: ${movers} чел.\n\n` +
      `📏 Дистанция: ${distanceKM.toFixed(1)} км\n` +
      `⏳ Время в пути: ~${timeText} мин.\n` +
      `💰 Примерная цена: ${finalPrice} GEL\n\n` +
      `Свяжитесь со мной для подтверждения!`
    );
    
    window.open(`https://wa.me/995599994875?text=${message}`, '_blank');
  };

  return (
    <div className="bg-white rounded-[2.5rem] p-6 md:p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-slate-100 relative overflow-hidden group/main">
      <div className="flex flex-col gap-8">
        
        {/* Step 1: Vehicle selection */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
             <h2 className="text-2xl font-black text-slate-900 tracking-tight">{t('title')}</h2>
             <p className="text-slate-500 text-sm font-medium">{t('subtitle')}</p>
          </div>
          
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 w-fit">
            {VEHICLES.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedVehicle(v.id)}
                className={cn(
                  "px-5 py-2.5 rounded-xl transition-all flex flex-col items-center gap-1",
                  selectedVehicle === v.id 
                    ? "bg-white text-emerald-600 shadow-md font-bold scale-105" 
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {v.id === 's' ? <Icons.Car size={18} /> : <Icons.Truck size={18} />}
                <span className="text-[10px] font-black uppercase tracking-widest">{v.id}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Layout: Form + Results */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Input Fields */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            
            {/* Address A */}
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200 group-focus-within:border-emerald-500 transition-colors">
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

            {/* Address B */}
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200 group-focus-within:border-teal-500 transition-colors">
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

            {/* Mover Counter */}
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
          </div>

          {/* Right Column: Calculations & CTA */}
          <div className="lg:col-span-5 h-full">
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white h-full relative overflow-hidden flex flex-col justify-between">
              
              {/* Status Header */}
              <div>
                <div className="flex items-center gap-2 text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] mb-4">
                  <span className={cn(
                    "w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,1)]",
                    (status === 'searching' || status === 'routing') && "animate-ping"
                  )} />
                  {status === 'searching' ? t('status_searching') : 
                   status === 'routing' ? t('status_routing') : 
                   status === 'error' ? t('status_error') : t('status_done')}
                </div>

                {/* Big Price Display */}
                <div className="flex items-baseline gap-2 mt-2">
                  <span className={cn(
                    "text-7xl font-black tracking-tighter transition-all duration-700",
                    status === 'done' ? "opacity-100 translate-y-0" : "opacity-20 translate-y-3"
                  )}>
                    {status === 'done' ? finalPrice : '--'}
                  </span>
                  <span className="text-3xl font-black text-emerald-500 tracking-tighter">₾</span>
                </div>
              </div>

              {/* Data Breakdown */}
              <div className="mt-8 space-y-6">
                <div className="grid grid-cols-2 gap-4 pb-6 border-b border-white/5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  <div className="space-y-1">
                    <span className="opacity-50 flex items-center gap-1.5"><Icons.Footprints size={12} /> {t('label_distance')}</span>
                    <span className="text-white text-sm block">{status === 'done' ? `${distanceKM.toFixed(1)} km` : '--'}</span>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="opacity-50 flex items-center justify-end gap-1.5"><Icons.Clock size={12} /> {t('label_duration')}</span>
                    <span className="text-white text-sm block">{status === 'done' ? `${Math.round(durationMin)} min` : '--'}</span>
                  </div>
                </div>

                <button
                  onClick={handleWhatsApp}
                  disabled={status !== 'done'}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white py-5 rounded-[1.5rem] font-black text-lg transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_-10px_rgba(16,185,129,0.3)] active:scale-95 group/btn"
                >
                  <Icons.MessageSquare size={22} fill="currentColor" className="group-hover/btn:rotate-12 transition-transform" />
                  <span>{t('calculate_button')}</span>
                </button>
              </div>

              {/* Decorative Truck Background */}
              <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none group-hover/main:opacity-10 transition-opacity">
                <Icons.Truck size={200} strokeWidth={1} />
              </div>
            </div>
            
            <p className="text-[10px] text-slate-400 text-center mt-4 font-medium italic px-6">
                * {t('disclaimer')}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
