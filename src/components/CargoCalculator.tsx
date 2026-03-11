"use client";

import { useState, useEffect, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import * as Icons from 'lucide-react';
import { trackWhatsAppClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { districtsData } from '@/data/districts';

const VEHICLES = [
  { id: 's', icon: 'Car', basePrice: 20, kmPrice: 1.2, minPrice: 0.2 },
  { id: 'm', icon: 'Truck', basePrice: 40, kmPrice: 1.5, minPrice: 0.3 },
  { id: 'l', icon: 'Truck', basePrice: 60, kmPrice: 2.0, minPrice: 0.5 },
  { id: 'xl', icon: 'Truck', basePrice: 100, kmPrice: 2.5, minPrice: 0.8 },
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

  // Dynamic Pricing Formula
  const vehicle = VEHICLES.find(v => v.id === selectedVehicle) || VEHICLES[2];
  const distanceKM = routeInfo ? routeInfo.distance / 1000 : 0;
  const durationMin = routeInfo ? routeInfo.duration / 60 : 0;
  
  const priceBase = vehicle.basePrice;
  const priceDistance = distanceKM * vehicle.kmPrice;
  const priceDuration = durationMin * vehicle.minPrice;
  const priceMovers = movers * 15;
  
  const estimatedPrice = Math.round(priceBase + priceDistance + priceDuration + priceMovers);

  const calculateRoute = useCallback(async () => {
    if (!addressA || !addressB) return;
    
    setStatus('searching');
    setRouteInfo(null);
    
    try {
      // 1. Geocode A & B (Tbilisi focused)
      const [resA, resB] = await Promise.all([
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=Tbilisi, ${addressA}&limit=1`),
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=Tbilisi, ${addressB}&limit=1`)
      ]);
      
      const [dataA, dataB] = await Promise.all([resA.json(), resB.json()]);
      
      if (dataA[0] && dataB[0]) {
        setStatus('routing');
        // 2. Fetch Real Route and Duration from OSRM
        const routeRes = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${dataA[0].lon},${dataA[0].lat};${dataB[0].lon},${dataB[0].lat}?overview=false`
        );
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
      console.error(err);
      setStatus('error');
    }
  }, [addressA, addressB]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (addressA.length > 3 && addressB.length > 3) {
        calculateRoute();
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [addressA, addressB, calculateRoute]);

  const handleWhatsApp = () => {
    trackWhatsAppClick('calculator');
    const vehicleName = t(`vehicle_${selectedVehicle}`);
    
    const message = encodeURIComponent(
      `Здравствуйте! Калькулятор на сайте посчитал заказ:\n\n` +
      `🚗 Авто: ${vehicleName}\n` +
      `📍 Откуда: ${addressA}\n` +
      `🏁 Куда: ${addressB}\n` +
      `💪 Грузчики: ${movers} чел.\n` +
      `📏 Дистанция: ${distanceKM.toFixed(1)} км\n` +
      `⏱ Время в пути: ${Math.round(durationMin)} мин.\n\n` +
      `💰 Предварительная цена: ${estimatedPrice} GEL\n\n` +
      `Перезвоните мне для подтверждения заказа.`
    );
    
    window.open(`https://wa.me/995599994875?text=${message}`, '_blank');
  };

  return (
    <div className="bg-white rounded-[2.5rem] p-6 md:p-10 shadow-premium border border-slate-100 relative overflow-hidden">
      <div className="flex flex-col gap-8">
        
        {/* Header Control */}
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
                  "px-5 py-2.5 rounded-xl transition-all flex items-center gap-2",
                  selectedVehicle === v.id 
                    ? "bg-white text-emerald-600 shadow-sm font-bold scale-105" 
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {v.id === 's' ? <Icons.Car size={18} /> : <Icons.Truck size={18} />}
                <span className="text-xs font-black uppercase tracking-widest">{v.id}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Section */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid md:grid-cols-2 gap-4">
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200 group-focus-within:border-emerald-500 transition-colors">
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
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200 group-focus-within:border-teal-500 transition-colors">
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

            {/* Movers Selection */}
            <div className="md:col-span-2 flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white shadow-sm rounded-xl flex items-center justify-center border border-slate-200">
                  <Icons.Users className="text-slate-400" size={20} />
                </div>
                <div>
                  <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('movers_count')}</span>
                  <span className="text-sm font-bold text-slate-700">{movers} {locale === 'ru' ? 'человека' : locale === 'ka' ? 'კაცი' : 'persons'}</span>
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

          {/* Price & Summary Display */}
          <div className="lg:col-span-5">
            <div className="bg-slate-900 rounded-[2rem] p-8 text-white relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Icons.Truck size={80} strokeWidth={1} />
              </div>
              
              <div className="relative z-10">
                <div className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                  <Icons.Zap size={12} fill="currentColor" />
                  {status === 'searching' ? t('status_searching') : 
                   status === 'routing' ? t('status_routing') : 
                   status === 'error' ? t('status_error') : t('status_done')}
                </div>

                <div className="flex items-baseline gap-2 mb-6">
                  <span className={cn(
                    "text-7xl font-black tracking-tighter transition-all duration-500",
                    status === 'done' ? "opacity-100 translate-y-0" : "opacity-30 translate-y-2"
                  )}>
                    {status === 'done' ? estimatedPrice : '--'}
                  </span>
                  <span className="text-3xl font-black text-emerald-500 tracking-tighter">₾</span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/10 text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <div className="space-y-1">
                    <span className="block opacity-50">{t('label_distance')}</span>
                    <span className="text-white">{status === 'done' ? `${distanceKM.toFixed(1)} км` : '--'}</span>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="block opacity-50">{t('label_duration')}</span>
                    <span className="text-white">{status === 'done' ? `${Math.round(durationMin)} мин` : '--'}</span>
                  </div>
                </div>

                <button
                  onClick={handleWhatsApp}
                  disabled={status !== 'done'}
                  className="mt-8 w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white py-5 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-900/20 active:scale-95 group/btn"
                >
                  <Icons.MessageCircle size={24} className="group-hover/btn:animate-pulse" />
                  <span>{t('calculate_button')}</span>
                </button>
              </div>
            </div>
            
            <p className="text-[10px] text-slate-400 text-center mt-4 font-medium italic">
                * {t('disclaimer')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
