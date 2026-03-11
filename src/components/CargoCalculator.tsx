"use client";

import { useState, useEffect, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import * as Icons from 'lucide-react';
import { trackWhatsAppClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { districtsData } from '@/data/districts';

const VEHICLES = [
  { id: 's', icon: 'Car', basePrice: 20, kmPrice: 1.2 },
  { id: 'm', icon: 'Truck', basePrice: 40, kmPrice: 1.5 },
  { id: 'l', icon: 'Truck', basePrice: 60, kmPrice: 2.0 },
  { id: 'xl', icon: 'Truck', basePrice: 100, kmPrice: 2.5 },
];

export default function CargoCalculator() {
  const t = useTranslations('CargoCalculator');
  const locale = useLocale();
  const [selectedVehicle, setSelectedVehicle] = useState('l');
  const [addressA, setAddressA] = useState('');
  const [addressB, setAddressB] = useState('');
  const [movers, setMovers] = useState(2);
  const [distance, setDistance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // Suggested districts from our data
  const suggestions = districtsData.map(d => d.name[locale as 'ka' | 'ru' | 'en']);

  // Calculate Price Logic
  const vehicle = VEHICLES.find(v => v.id === selectedVehicle) || VEHICLES[2];
  const distanceKM = distance ? distance / 1000 : 0;
  const estimatedPrice = Math.round(
    vehicle.basePrice + 
    (movers * 15) + 
    (distanceKM * vehicle.kmPrice)
  );

  const fetchDistance = useCallback(async () => {
    if (!addressA || !addressB) return;
    
    setLoading(true);
    setError(false);
    
    try {
      // 1. Geocode A
      const resA = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=Tbilisi, ${addressA}&limit=1`);
      const dataA = await resA.json();
      
      // 2. Geocode B
      const resB = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=Tbilisi, ${addressB}&limit=1`);
      const dataB = await resB.json();
      
      if (dataA[0] && dataB[0]) {
        // 3. Routing OSRM
        const routeRes = await fetch(`http://router.project-osrm.org/route/v1/driving/${dataA[0].lon},${dataA[0].lat};${dataB[0].lon},${dataB[0].lat}?overview=false`);
        const routeData = await routeRes.json();
        
        if (routeData.routes && routeData.routes[0]) {
          setDistance(routeData.routes[0].distance);
        } else {
          // Fallback if no route found (straight line * 1.4)
          setDistance(10000); // 10km default if anything fails but addresses exist
        }
      } else {
        setError(true);
      }
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [addressA, addressB]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (addressA.length > 3 && addressB.length > 3) {
        fetchDistance();
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [addressA, addressB, fetchDistance]);

  const handleWhatsApp = () => {
    trackWhatsAppClick('calculator');
    const vehicleName = t(`vehicle_${selectedVehicle}`);
    
    const message = encodeURIComponent(
      `Здравствуйте! Хочу заказать переезд.\n\n` +
      `🚗 Транспорт: ${vehicleName}\n` +
      `📍 Откуда: ${addressA}\n` +
      `🏁 Куда: ${addressB}\n` +
      `💪 Грузчики: ${movers} чел.\n` +
      `🗺 Дистанция: ${distanceKM.toFixed(1)} км\n\n` +
      `💰 Примерная цена: ${estimatedPrice} GEL\n\n` +
      `Жду вашего звонка для подтверждения.`
    );
    
    window.open(`https://wa.me/995599994875?text=${message}`, '_blank');
  };

  return (
    <div className="bg-white/40 backdrop-blur-3xl rounded-3xl p-6 md:p-8 shadow-premium border border-white/50 ring-1 ring-slate-200/50">
      <div className="flex flex-col gap-6">
        
        {/* Step 1: Vehicle Selection (Compact) */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">{t('vehicle_size')}</span>
          <div className="flex bg-slate-100/50 p-1 rounded-2xl border border-slate-200/50">
            {VEHICLES.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedVehicle(v.id)}
                className={cn(
                  "px-4 py-2 rounded-xl transition-all flex items-center gap-2",
                  selectedVehicle === v.id 
                    ? "bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200 font-bold" 
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {v.id === 's' ? <Icons.Car size={16} /> : <Icons.Truck size={16} />}
                <span className="text-xs uppercase">{v.id}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Addresses (Flatter) */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="relative">
            <Icons.MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              list="districts-list"
              value={addressA}
              onChange={(e) => setAddressA(e.target.value)}
              placeholder={t('address_from')}
              className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-bold"
            />
          </div>
          <div className="relative">
            <Icons.Navigation size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              list="districts-list"
              value={addressB}
              onChange={(e) => setAddressB(e.target.value)}
              placeholder={t('address_to')}
              className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all font-bold"
            />
          </div>
          
          <datalist id="districts-list">
            {suggestions.map(s => <option key={s} value={s} />)}
          </datalist>
        </div>

        {/* Step 3: Movers & Calculation */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/50">
          <div className="flex items-center gap-6">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-emerald-700/60 uppercase tracking-widest leading-none mb-2">{t('movers_count')}</span>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setMovers(Math.max(0, movers - 1))}
                  className="w-8 h-8 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 hover:bg-emerald-50"
                >
                  <Icons.Minus size={14} />
                </button>
                <span className="font-black text-xl text-slate-900 w-6 text-center">{movers}</span>
                <button 
                  onClick={() => setMovers(movers + 1)}
                  className="w-8 h-8 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 hover:bg-emerald-50"
                >
                  <Icons.Plus size={14} />
                </button>
              </div>
            </div>

            <div className="h-10 w-px bg-emerald-200 hidden md:block"></div>

            <div className="flex flex-col">
               <span className="text-[10px] font-black text-emerald-700/60 uppercase tracking-widest leading-none mb-1">
                 {loading ? 'Calculating...' : error ? 'Check Addresses' : `~ ${distanceKM.toFixed(1)} km`}
               </span>
               <div className="flex items-baseline gap-1">
                 <span className="text-3xl font-black text-slate-900 leading-none">{estimatedPrice}</span>
                 <span className="text-xl font-black text-emerald-600 tracking-tighter">₾</span>
               </div>
            </div>
          </div>

          <button
            onClick={handleWhatsApp}
            disabled={loading || !addressA || !addressB}
            className="w-full md:w-auto bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-4 rounded-xl font-black transition-all flex items-center justify-center gap-3 shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:grayscale group"
          >
            <Icons.MessageCircle size={20} className="group-hover:animate-pulse" />
            <span>{t('calculate_button')}</span>
          </button>
        </div>
        
        <p className="text-[10px] text-slate-400 text-center font-medium italic opacity-80">
          * {t('disclaimer')}
        </p>
      </div>
    </div>
  );
}
