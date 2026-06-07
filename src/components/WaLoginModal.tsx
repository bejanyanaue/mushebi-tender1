'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getOrCreateSession } from '@/lib/wa-auth';

interface Props {
  userType: 'client' | 'worker';
  lang?: 'ru' | 'ka' | 'en';
  onClose?: () => void;
}

const LABELS = {
  ru: {
    title: 'Войти через WhatsApp',
    subtitle: 'Нажмите кнопку — откроется WhatsApp с готовым сообщением. Просто отправьте его.',
    btn: 'Открыть WhatsApp',
    waiting: 'Ожидаем подтверждения…',
    hint: 'Отправьте сообщение в WhatsApp и вернитесь сюда',
    success: 'Вы вошли! Переходим…',
  },
  ka: {
    title: 'შესვლა WhatsApp-ით',
    subtitle: 'დააჭირეთ ღილაკს — WhatsApp გაიხსნება მზა შეტყობინებით. უბრალოდ გაგზავნეთ.',
    btn: 'WhatsApp-ის გახსნა',
    waiting: 'ველოდებით დადასტურებას…',
    hint: 'გაგზავნეთ შეტყობინება WhatsApp-ში და დაბრუნდით',
    success: 'შესვლა წარმატებულია! გადავდივართ…',
  },
  en: {
    title: 'Login via WhatsApp',
    subtitle: 'Tap the button — WhatsApp will open with a ready message. Just send it.',
    btn: 'Open WhatsApp',
    waiting: 'Waiting for confirmation…',
    hint: 'Send the message in WhatsApp then return here',
    success: 'Logged in! Redirecting…',
  },
};

export default function WaLoginModal({ userType, lang = 'ru', onClose }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<'idle' | 'waiting' | 'success'>('idle');
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const L = LABELS[lang] ?? LABELS.ru;

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const startPolling = useCallback((sessionId: string) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/auth/wa/status?session=${sessionId}`);
        const json = await res.json();
        if (json.linked) {
          stopPolling();
          setStep('success');
          setTimeout(() => {
            router.push(json.redirect ?? (userType === 'worker' ? '/tender/dashboard' : '/tender/create-client'));
          }, 1200);
        }
      } catch { /* network blip — keep polling */ }
    }, 2000);
  }, [router, userType]);

  useEffect(() => () => stopPolling(), []);

  const handleOpen = async () => {
    const sessionId = getOrCreateSession();

    const res = await fetch('/api/auth/wa/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, user_type: userType, lang }),
    });
    const json = await res.json();
    if (!json.wa_url) return;

    setWaUrl(json.wa_url);
    window.open(json.wa_url, '_blank');
    setStep('waiting');
    startPolling(sessionId);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl">

        {/* Logo */}
        <div className="text-center mb-5">
          <div className="text-5xl mb-2">
            {step === 'success' ? '✅' : step === 'waiting' ? '⏳' : '💬'}
          </div>
          <h2 className="font-bold text-gray-900 text-lg">{L.title}</h2>
          {step === 'idle' && (
            <p className="text-gray-400 text-sm mt-1">{L.subtitle}</p>
          )}
          {step === 'waiting' && (
            <p className="text-gray-500 text-sm mt-1 animate-pulse">{L.hint}</p>
          )}
          {step === 'success' && (
            <p className="text-green-600 font-semibold text-sm mt-1">{L.success}</p>
          )}
        </div>

        {step === 'idle' && (
          <button
            onClick={handleOpen}
            className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-2xl transition-colors text-base"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            {L.btn}
          </button>
        )}

        {step === 'waiting' && waUrl && (
          <button
            onClick={() => window.open(waUrl, '_blank')}
            className="w-full text-green-600 font-semibold text-sm py-3 rounded-2xl border border-green-200 hover:bg-green-50 transition-colors"
          >
            Открыть WhatsApp снова
          </button>
        )}

        {step !== 'success' && onClose && (
          <button onClick={onClose}
            className="w-full text-gray-400 text-sm mt-3 py-2 hover:text-gray-600 transition-colors">
            Отмена
          </button>
        )}
      </div>
    </div>
  );
}
