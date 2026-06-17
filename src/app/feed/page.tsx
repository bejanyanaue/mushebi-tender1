'use client';

import { useState, useEffect } from 'react';

type AuthState =
  | { status: 'idle' }
  | { status: 'pending'; waUrl: string; sessionId: string }
  | { status: 'authed'; phone: string; name: string };

export default function FeedPage() {
  const [text, setText] = useState('');
  const [auth, setAuth] = useState<AuthState>({ status: 'idle' });
  const [posting, setPosting] = useState(false);
  const [done, setDone] = useState<{ token: string } | null>(null);
  const [error, setError] = useState('');

  // Восстанавливаем сессию из localStorage
  useEffect(() => {
    const saved = localStorage.getItem('wa_session');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.phone) setAuth({ status: 'authed', phone: parsed.phone, name: parsed.name ?? '' });
      } catch {}
    }
  }, []);

  // Поллинг статуса WhatsApp сессии — после авторизации автоматически публикуем
  useEffect(() => {
    if (auth.status !== 'pending') return;
    const { sessionId } = auth;

    const interval = setInterval(async () => {
      try {
        const sessionRes = await fetch(`/api/auth/wa/session?session_id=${sessionId}`);
        if (!sessionRes.ok) return;
        const sessionData = await sessionRes.json();
        if (!sessionData.linked || !sessionData.phone) return;

        clearInterval(interval);
        const phone = sessionData.phone;
        const name = sessionData.wa_name ?? '';
        setAuth({ status: 'authed', phone, name });
        localStorage.setItem('wa_session', JSON.stringify({ phone, name }));

        // Автоматически публикуем заявку после авторизации
        if (text.trim()) {
          setPosting(true);
          try {
            const res = await fetch('/api/tender/create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                cargo_description: text.trim(),
                client_phone: phone,
                client_name: name || 'Клиент',
              }),
            });
            const data = await res.json();
            if (res.ok) {
              setDone({ token: data.order.token });
              setText('');
            } else {
              setError(data.error ?? 'Ошибка публикации');
            }
          } catch {
            setError('Ошибка сети. Попробуйте ещё раз.');
          } finally {
            setPosting(false);
          }
        }
      } catch {}
    }, 2000);

    return () => clearInterval(interval);
  }, [auth, text]);

  async function handlePublish() {
    if (!text.trim()) return;
    setError('');

    // Не авторизован — запускаем WhatsApp auth
    if (auth.status === 'idle') {
      const sessionId = 'msb_' + crypto.randomUUID();
      const res = await fetch('/api/auth/wa/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, user_type: 'client', lang: 'ru' }),
      });
      const data = await res.json();
      setAuth({ status: 'pending', waUrl: data.wa_url, sessionId });
      return;
    }

    // Авторизован — публикуем
    if (auth.status === 'authed') {
      setPosting(true);
      try {
        const res = await fetch('/api/tender/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cargo_description: text.trim(),
            client_phone: auth.phone,
            client_name: auth.name || 'Клиент',
          }),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error ?? 'Ошибка'); return; }
        setDone({ token: data.order.token });
        setText('');
      } catch {
        setError('Ошибка сети. Попробуйте ещё раз.');
      } finally {
        setPosting(false);
      }
    }
  }

  // Успешно опубликовано
  if (done) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold mb-2">Заявка опубликована!</h2>
          <p className="text-gray-500 mb-6">Исполнители уже видят вашу заявку и скоро ответят.</p>
          <a
            href={`/feed/${done.token}`}
            className="block bg-green-500 text-white rounded-xl py-3 font-semibold hover:bg-green-600 transition"
          >
            Посмотреть заявку →
          </a>
          <button
            onClick={() => setDone(null)}
            className="mt-3 text-sm text-gray-400 hover:text-gray-600"
          >
            Создать новую
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg">

        {/* Лого */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">mushebi.ge</h1>
          <p className="text-gray-500 text-sm mt-1">Опишите задачу — исполнители предложат цену</p>
        </div>

        {/* Карточка создания поста */}
        <div className="bg-white rounded-2xl shadow p-4">

          {/* Аватар + поле */}
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 text-green-600 font-bold">
              {auth.status === 'authed' ? auth.name?.[0]?.toUpperCase() ?? '👤' : '👤'}
            </div>
            <textarea
              className="flex-1 resize-none outline-none text-gray-800 placeholder-gray-400 text-base leading-relaxed"
              placeholder="Что нужно сделать? Опишите задачу..."
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <div className="border-t mt-3 pt-3 flex items-center justify-between">
            <span className="text-xs text-gray-400">{text.length > 0 ? `${text.length} симв.` : ''}</span>
            <button
              onClick={handlePublish}
              disabled={!text.trim() || posting}
              className="bg-green-500 hover:bg-green-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold px-6 py-2 rounded-xl transition text-sm"
            >
              {posting ? 'Публикуем...' : 'Опубликовать'}
            </button>
          </div>
        </div>

        {/* WhatsApp авторизация */}
        {auth.status === 'pending' && (
          <div className="bg-white rounded-2xl shadow p-5 mt-4 text-center">
            <div className="text-3xl mb-3">📱</div>
            <h3 className="font-semibold text-gray-800 mb-1">Подтвердите через WhatsApp</h3>
            <p className="text-gray-500 text-sm mb-4">
              Нажмите кнопку ниже — откроется WhatsApp с готовым сообщением. Отправьте его и вернитесь сюда.
            </p>
            <a
              href={auth.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-green-500 text-white rounded-xl py-3 font-semibold hover:bg-green-600 transition mb-3"
            >
              Открыть WhatsApp →
            </a>
            <p className="text-xs text-gray-400 animate-pulse">Ожидаем подтверждения...</p>
          </div>
        )}

        {/* Авторизован */}
        {auth.status === 'authed' && (
          <div className="text-center mt-3 flex items-center justify-center gap-3">
            <a href="/feed/my" className="text-xs text-green-600 font-medium underline">
              Мои заказы →
            </a>
            <span className="text-gray-300">|</span>
            <span className="text-xs text-gray-400">{auth.name || auth.phone}</span>
            <button
              onClick={() => { localStorage.removeItem('wa_session'); setAuth({ status: 'idle' }); }}
              className="text-xs text-gray-400 underline"
            >
              Выйти
            </button>
          </div>
        )}

        {error && (
          <p className="text-center text-red-500 text-sm mt-3">{error}</p>
        )}
      </div>
    </div>
  );
}
