'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const SPECIALIZATIONS = [
  { value: 'general', label: 'Грузоперевозки / разнорабочий' },
  { value: 'moving', label: 'Переезды' },
  { value: 'cleaning', label: 'Уборка' },
  { value: 'repair', label: 'Ремонт / строительство' },
  { value: 'electrician', label: 'Электрика' },
  { value: 'plumber', label: 'Сантехника' },
  { value: 'assembly', label: 'Сборка мебели' },
];

export default function LoginClient() {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [loginForm, setLoginForm] = useState({ phone: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '', phone: '', password: '', specialization: 'general',
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/driver/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error); return; }
      router.push('/tender/dashboard');
    } catch {
      setError('Ошибка сети. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/driver/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error); return; }
      setSuccess(json.message);
    } catch {
      setError('Ошибка сети. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 w-full max-w-sm p-6">

        {/* Logo */}
        <div className="text-center mb-6">
          <span className="text-4xl">🛠️</span>
          <h1 className="text-xl font-bold text-gray-900 mt-2">mushebi.ge</h1>
          <p className="text-gray-400 text-sm mt-1">Биржа заказов для мастеров</p>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-2xl p-1 mb-6">
          <button
            onClick={() => { setTab('login'); setError(null); setSuccess(null); }}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'login' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            Войти
          </button>
          <button
            onClick={() => { setTab('register'); setError(null); setSuccess(null); }}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'register' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            Регистрация
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 text-red-700 text-sm mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-100 rounded-2xl px-4 py-3 text-green-700 text-sm mb-4">
            {success}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="tel" placeholder="+995 ..." required
              value={loginForm.phone}
              onChange={(e) => setLoginForm({ ...loginForm, phone: e.target.value })}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors"
            />
            <input
              type="password" placeholder="Пароль" required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors"
            />
            <button
              type="submit" disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-bold py-3 rounded-2xl transition-colors text-sm mt-1"
            >
              {loading ? '…' : 'Войти'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="flex flex-col gap-3">
            <input
              type="text" placeholder="Ваше имя" required
              value={regForm.name}
              onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors"
            />
            <input
              type="tel" placeholder="+995 ..." required
              value={regForm.phone}
              onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors"
            />
            <input
              type="password" placeholder="Пароль (мин. 6 символов)" required
              value={regForm.password}
              onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors"
            />
            <select
              value={regForm.specialization}
              onChange={(e) => setRegForm({ ...regForm, specialization: e.target.value })}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors bg-white"
            >
              {SPECIALIZATIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <button
              type="submit" disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-bold py-3 rounded-2xl transition-colors text-sm mt-1"
            >
              {loading ? '…' : 'Отправить заявку'}
            </button>
            <p className="text-gray-400 text-xs text-center">
              После регистрации менеджер активирует ваш аккаунт
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
