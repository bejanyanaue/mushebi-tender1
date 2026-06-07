'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const SPECIALIZATIONS = [
  { value: 'moving',      emoji: '🚛', ru: 'Грузоперевозки (машина)', ka: 'გადაზიდვა (მანქანა)', en: 'Truck transport' },
  { value: 'movers',      emoji: '💪', ru: 'Грузчик (физическая работа)', ka: 'მოამბარე', en: 'Mover / loader' },
  { value: 'electrician', emoji: '⚡', ru: 'Электрик', ka: 'ელექტრიკოსი', en: 'Electrician' },
  { value: 'plumber',     emoji: '🔧', ru: 'Сантехник', ka: 'სანტექნიკოსი', en: 'Plumber' },
  { value: 'cleaning',    emoji: '🧹', ru: 'Уборка', ka: 'დალაგება', en: 'Cleaning' },
  { value: 'assembly',    emoji: '🛋️', ru: 'Сборка мебели', ka: 'ავეჯის აწყობა', en: 'Furniture assembly' },
];

const LABELS = {
  ru: { title: 'Что вы умеете?', subtitle: 'Выберите свою специализацию — вы будете получать заказы только по ней.', btn: 'Начать получать заказы', vehicle: 'Тип вашего транспорта (необязательно)', vehiclePlaceholder: 'Газель, Бусик, Грузовик…' },
  ka: { title: 'რა იცით?', subtitle: 'აირჩიეთ სპეციალიზაცია — მიიღებთ შეკვეთებს მხოლოდ ამ კატეგორიაში.', btn: 'დაიწყეთ შეკვეთების მიღება', vehicle: 'თქვენი ტრანსპორტი (სურვილისამებრ)', vehiclePlaceholder: 'გაზელი, მიკროავტობუსი…' },
  en: { title: 'What can you do?', subtitle: 'Choose your specialization — you\'ll only receive matching orders.', btn: 'Start receiving orders', vehicle: 'Your vehicle (optional)', vehiclePlaceholder: 'Van, Truck, Minibus…' },
};

export default function OnboardingClient({ userId, name, lang }: {
  userId: string;
  name: string;
  lang: 'ru' | 'ka' | 'en';
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const L = LABELS[lang] ?? LABELS.ru;

  const handleSubmit = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      await fetch('/api/auth/wa/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, specialization: selected, vehicle_info: vehicleInfo }),
      });
      router.push('/tender/dashboard');
    } catch {
      setLoading(false);
    }
  };

  const langKey = lang as 'ru' | 'ka' | 'en';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 w-full max-w-sm p-6">

        <div className="text-center mb-6">
          <span className="text-4xl">🛠️</span>
          <h1 className="text-xl font-bold text-gray-900 mt-2">{name ? `${name}, п` : 'П'}{L.title.slice(1)}</h1>
          <p className="text-gray-400 text-sm mt-1">{L.subtitle}</p>
        </div>

        <div className="flex flex-col gap-2 mb-4">
          {SPECIALIZATIONS.map((s) => (
            <button key={s.value} onClick={() => setSelected(s.value)}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-colors ${
                selected === s.value
                  ? 'border-orange-400 bg-orange-50'
                  : 'border-gray-100 hover:border-gray-200'
              }`}>
              <span className="text-2xl">{s.emoji}</span>
              <span className="font-semibold text-gray-800 text-sm">{s[langKey]}</span>
            </button>
          ))}
        </div>

        {(selected === 'moving') && (
          <input
            type="text" placeholder={L.vehiclePlaceholder}
            value={vehicleInfo} onChange={(e) => setVehicleInfo(e.target.value)}
            className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 mb-4"
          />
        )}

        <button onClick={handleSubmit} disabled={!selected || loading}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-bold py-3 rounded-2xl transition-colors text-sm">
          {loading ? '…' : L.btn}
        </button>
      </div>
    </div>
  );
}
