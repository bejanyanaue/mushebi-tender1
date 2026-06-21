'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

interface Bid {
  id: string;
  driver_id: string;
  amount: number;
  comment: string | null;
  status: string;
  created_at: string;
  contact_requested: boolean | null;
  contact_shared: boolean | null;
  tender_drivers: { name: string } | null;
}

interface Order {
  id: string;
  token: string;
  status: string;
  cargo_description: string | null;
  live_brief_ai: string | null;
  localized_description: Record<string, string> | null;
  client_phone: string | null;
  scheduled_at: string | null;
  notes: string | null;
  created_at: string;
  meeting_time: string | null;
  meeting_confirmed: boolean | null;
}

interface Question {
  id: string;
  driver_id: string;
  question_original: string;
  question_translated: Record<string, string> | null;
  answer_original: string | null;
  answer_translated: Record<string, string> | null;
  answered_by: string;
  status: string;
  created_at: string;
  tender_drivers: { name: string; driver_language: string } | { name: string; driver_language: string }[] | null;
}

// Supabase returns related rows as array; normalize to single object
function normalizeBids(data: unknown[] | null): Bid[] {
  if (!data) return [];
  return data.map((b) => {
    const bid = b as Bid & { tender_drivers: { name: string } | { name: string }[] | null };
    return {
      ...bid,
      tender_drivers: Array.isArray(bid.tender_drivers) ? bid.tender_drivers[0] ?? null : bid.tender_drivers,
    };
  });
}

export default function FeedOrderPage() {
  const { token } = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [clientPhone, setClientPhone] = useState<string | null>(null);
  const [driverInfo, setDriverInfo] = useState<{ id: string; name: string; lang?: string } | null>(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [askingQuestion, setAskingQuestion] = useState(false);
  const [answerText, setAnswerText] = useState<Record<string, string>>({});
  const [answeringId, setAnsweringId] = useState<string | null>(null);

  const [sharingContact, setSharingContact] = useState(false);
  const [meetingAction, setMeetingAction] = useState<'confirming' | 'declining' | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Чат с заказчиком
  const [messages, setMessages] = useState<{ id: string; sender_role: string; text: string; original_text?: string; created_at: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // AI Advisor
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorMessages, setAdvisorMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);
  const [advisorInput, setAdvisorInput] = useState('');
  const [advisorLoading, setAdvisorLoading] = useState(false);

  // Получаем данные пользователя: клиент из localStorage, исполнитель из URL ?driver_id=
  useEffect(() => {
    try {
      const saved = localStorage.getItem('wa_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        setClientPhone(parsed.phone ?? null);
      }

      // Если пришёл по ссылке из Telegram с driver_id — сохраняем
      const urlDriverId = searchParams.get('driver_id');
      if (urlDriverId) {
        supabaseBrowser
          .from('tender_drivers')
          .select('id, name, driver_language')
          .eq('id', urlDriverId)
          .single()
          .then(({ data }) => {
            if (data) {
              const info = { id: data.id, name: data.name, lang: data.driver_language ?? 'ru' };
              setDriverInfo(info);
              localStorage.setItem('tg_driver', JSON.stringify(info));
            }
          });
        return;
      }

      // Иначе берём из localStorage
      const driverSaved = localStorage.getItem('tg_driver');
      if (driverSaved) {
        const parsed = JSON.parse(driverSaved);
        if (parsed.id) setDriverInfo({ id: parsed.id, name: parsed.name ?? '' });
      }
    } catch {}
  }, [searchParams]);

  // Push подписка — для всех кто открывает страницу заявки
  useEffect(() => {
    if (!token) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;

    async function subscribePush() {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') return;
        const reg = await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        const sub = existing ?? await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        });
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, subscription: sub.toJSON() }),
        });
      } catch (e) {
        console.warn('[push subscribe]', e);
      }
    }
    subscribePush();
  }, [token]);

  // Загружаем заказ
  useEffect(() => {
    if (!token) return;

    async function load() {
      const { data: orderData } = await supabaseBrowser
        .from('tender_orders')
        .select('id, token, status, cargo_description, live_brief_ai, localized_description, client_phone, scheduled_at, notes, created_at, meeting_time, meeting_confirmed')
        .eq('token', token)
        .single();

      if (!orderData) { setLoading(false); return; }
      setOrder(orderData);

      const { data: bidsData } = await supabaseBrowser
        .from('tender_bids')
        .select('id, driver_id, amount, comment, status, created_at, contact_requested, contact_shared, tender_drivers(name)')
        .eq('order_id', orderData.id)
        .neq('status', 'withdrawn')
        .gt('amount', 0)
        .order('amount', { ascending: true });

      setBids(normalizeBids(bidsData));
      setLoading(false);

      // Загружаем вопросы отдельно через наш API (с blind логикой)
      loadQuestions(orderData.id);

      // Загружаем сообщения чата если заказ уже в работе
      if (['selected', 'completed', 'in_progress'].includes(orderData.status)) {
        const mRes = await fetch(`/api/messages/list?order_id=${orderData.id}&viewer_role=driver`);
        if (mRes.ok) {
          const mData = await mRes.json();
          setMessages(mData.messages ?? []);
        }
      }
    }

    load();
  }, [token]);

  // Realtime — обновляем ставки и сообщения
  useEffect(() => {
    if (!order?.id) return;

    const channel = supabaseBrowser
      .channel(`order-bids-${order.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'order_messages',
        filter: `order_id=eq.${order.id}`,
      }, (payload) => {
        const m = payload.new as { id: string; sender_role: string; text: string; created_at: string };
        setMessages(prev => prev.some(p => p.id === m.id) ? prev : [...prev, m]);
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'tender_bids',
        filter: `order_id=eq.${order.id}`,
      }, async () => {
        const { data } = await supabaseBrowser
          .from('tender_bids')
          .select('id, driver_id, amount, comment, status, created_at, contact_requested, contact_shared, tender_drivers(name)')
          .eq('order_id', order.id)
          .neq('status', 'withdrawn')
          .gt('amount', 0)
          .order('amount', { ascending: true });
        setBids(normalizeBids(data));
      })
      .subscribe();

    return () => { supabaseBrowser.removeChannel(channel); };
  }, [order?.id]);

  async function loadQuestions(orderId: string) {
    const driverSaved = localStorage.getItem('tg_driver');
    const driverId = driverSaved ? JSON.parse(driverSaved).id : null;
    const waSession = localStorage.getItem('wa_session');
    const isClient = !!waSession;

    const params = new URLSearchParams({ order_id: orderId });
    if (isClient) {
      params.set('role', 'client');
    } else if (driverId) {
      params.set('role', 'driver');
      params.set('driver_id', driverId);
    } else {
      return;
    }

    const res = await fetch(`/api/questions/list?${params}`);
    if (res.ok) {
      const data = await res.json();
      setQuestions(data.questions ?? []);
    }
  }

  async function sendChatMessage() {
    if (!chatInput.trim() || !order || !driverInfo) return;
    setSendingMsg(true);
    const text = chatInput.trim();
    setChatInput('');
    try {
      await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order.id, sender_role: 'driver', sender_id: driverInfo.id, text, lang: driverInfo.lang ?? 'ru' }),
      });
      setMessages(prev => [...prev, { id: Date.now().toString(), sender_role: 'driver', text, created_at: new Date().toISOString() }]);
    } finally {
      setSendingMsg(false);
    }
  }

  async function askQuestion() {
    if (!newQuestion.trim() || !order || !driverInfo) return;
    setAskingQuestion(true);
    try {
      const res = await fetch('/api/questions/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: order.id,
          driver_id: driverInfo.id,
          question: newQuestion.trim(),
          lang: 'ru',
        }),
      });
      if (res.ok) {
        setNewQuestion('');
        await loadQuestions(order.id);
      }
    } finally {
      setAskingQuestion(false);
    }
  }

  async function submitAnswer(questionId: string) {
    const answer = answerText[questionId];
    if (!answer?.trim() || !clientPhone) return;
    setAnsweringId(questionId);
    try {
      const res = await fetch('/api/questions/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: questionId,
          answer: answer.trim(),
          lang: 'ru',
          client_phone: clientPhone,
        }),
      });
      if (res.ok && order) {
        setAnswerText(prev => ({ ...prev, [questionId]: '' }));
        await loadQuestions(order.id);
      }
    } finally {
      setAnsweringId(null);
    }
  }

  async function askAdvisor() {
    if (!advisorInput.trim() || !order) return;
    const userMsg = advisorInput.trim();
    setAdvisorInput('');
    setAdvisorMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setAdvisorLoading(true);

    const role = isOwner ? 'client' : 'driver';
    const userId = isOwner ? clientPhone! : driverInfo!.id;

    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, order_id: order.id, message: userMsg, user_id: userId, lang: 'ru' }),
      });
      const data = await res.json();
      setAdvisorMessages(prev => [...prev, { role: 'ai', text: data.reply ?? 'Нет ответа' }]);
    } catch {
      setAdvisorMessages(prev => [...prev, { role: 'ai', text: '❌ Ошибка соединения' }]);
    } finally {
      setAdvisorLoading(false);
    }
  }

  async function submitRating(stars: number) {
    if (!order || !winner) return;
    setRating(stars);
    await fetch('/api/tender/rate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_token: token, driver_id: winner.driver_id, stars }),
    });
    setRatingSubmitted(true);
  }

  async function respondToMeeting(action: 'confirm' | 'decline') {
    if (!order) return;
    setMeetingAction(action === 'confirm' ? 'confirming' : 'declining');
    try {
      await fetch('/api/tender/meeting-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_token: token, action }),
      });
      setOrder(prev => prev ? {
        ...prev,
        meeting_confirmed: action === 'confirm' ? true : null,
        meeting_time: action === 'decline' ? null : prev.meeting_time,
        status: action === 'decline' ? 'bidding' : prev.status,
      } : prev);
    } finally {
      setMeetingAction(null);
    }
  }

  async function shareContact() {
    if (!token) return;
    setSharingContact(true);
    try {
      await fetch('/api/tender/share-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_token: token }),
      });
      // Обновляем ставки чтобы banner исчез
      const { data } = await supabaseBrowser
        .from('tender_bids')
        .select('id, driver_id, amount, comment, status, created_at, contact_requested, contact_shared, tender_drivers(name)')
        .eq('order_id', order!.id)
        .neq('status', 'withdrawn')
        .gt('amount', 0)
        .order('amount', { ascending: true });
      setBids(normalizeBids(data));
    } finally {
      setSharingContact(false);
    }
  }

  async function acceptBid(bidId: string) {
    setAccepting(bidId);
    try {
      const res = await fetch('/api/tender/accept-bid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bid_id: bidId, order_token: token }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setOrder(prev => prev ? { ...prev, status: 'selected' } : prev);
        setBids(prev => prev.map(b => ({
          ...b,
          status: b.id === bidId ? 'winner' : 'rejected',
        })));
      } else {
        alert(json.error ?? 'Ошибка при выборе исполнителя');
      }
    } finally {
      setAccepting(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">Загружаем заявку...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-8 text-center max-w-sm">
          <div className="text-4xl mb-3">🔒</div>
          <p className="text-gray-700 font-medium">Заявка не найдена</p>
          <p className="text-gray-400 text-sm mt-1">Проверьте ссылку</p>
        </div>
      </div>
    );
  }

  const isOwner = clientPhone && order.client_phone === clientPhone;
  const statusLabels: Record<string, { label: string; color: string }> = {
    bidding:      { label: '🟢 Принимаем предложения', color: 'text-green-600 bg-green-50' },
    selected:     { label: '✅ Исполнитель выбран',    color: 'text-blue-600 bg-blue-50' },
    in_progress:  { label: '🔄 В работе',              color: 'text-yellow-600 bg-yellow-50' },
    completed:    { label: '✅ Выполнено',              color: 'text-gray-600 bg-gray-100' },
    cancelled:    { label: '❌ Отменено',               color: 'text-red-600 bg-red-50' },
  };
  const statusInfo = statusLabels[order.status] ?? { label: order.status, color: 'text-gray-500 bg-gray-100' };
  const activeBids = bids.filter(b => b.status !== 'rejected');
  const winner = bids.find(b => b.status === 'winner');

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Шапка */}
      <div className="bg-white border-b px-4 py-4 flex items-center gap-3">
        <a href="/feed" className="text-gray-400 hover:text-gray-600">←</a>
        <div>
          <h1 className="font-bold text-gray-900">mushebi.ge</h1>
          <p className="text-xs text-gray-400">Заявка #{token.slice(0, 8)}</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-4">

        {/* Карточка заявки */}
        <div className="bg-white rounded-2xl shadow p-5">
          <div className="flex items-start justify-between mb-3">
            <span className={`text-xs font-medium px-3 py-1 rounded-full ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
            <span className="text-xs text-gray-400">
              {new Date(order.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <p className="text-gray-800 text-base leading-relaxed">
            {(driverInfo?.lang && order.localized_description?.[driverInfo.lang])
              ? order.localized_description[driverInfo.lang]
              : (order.localized_description?.ru ?? order.localized_description?.en ?? order.localized_description?.ka ?? order.cargo_description ?? 'Описание не указано')}
          </p>

          {order.scheduled_at && (
            <p className="text-sm text-gray-500 mt-2">
              📅 {new Date(order.scheduled_at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
          {order.notes && (
            <p className="text-sm text-gray-500 mt-1">📝 {order.notes}</p>
          )}
        </div>

        {/* Ставки */}
        <div className="bg-white rounded-2xl shadow p-5">
          <h2 className="font-semibold text-gray-800 mb-4">
            {activeBids.length > 0
              ? `Предложения исполнителей (${activeBids.length})`
              : 'Ожидаем предложений...'}
          </h2>

          {activeBids.length === 0 && (
            <div className="text-center py-6">
              <div className="text-3xl mb-2">⏳</div>
              <p className="text-gray-400 text-sm">Исполнители получили уведомление и скоро ответят</p>
            </div>
          )}

          <div className="space-y-3">
            {activeBids.map((bid) => {
              const isWinner = bid.status === 'winner';
              return (
                <div
                  key={bid.id}
                  className={`border rounded-xl p-4 ${isWinner ? 'border-green-400 bg-green-50' : 'border-gray-100'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-sm">
                        {bid.tender_drivers?.name?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 text-sm">
                          {bid.tender_drivers?.name ?? 'Исполнитель'}
                          {isWinner && <span className="ml-2 text-green-600 text-xs">✅ Выбран</span>}
                        </p>
                        {bid.comment && (
                          <p className="text-xs text-gray-500 mt-0.5">💬 {bid.comment}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">{bid.amount} ₾</p>
                    </div>
                  </div>

                  {/* Кнопка принять — только владелец и статус bidding */}
                  {isOwner && order.status === 'bidding' && !isWinner && (
                    <button
                      onClick={() => acceptBid(bid.id)}
                      disabled={accepting === bid.id}
                      className="mt-3 w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white font-semibold py-2 rounded-xl text-sm transition"
                    >
                      {accepting === bid.id ? 'Подтверждаем...' : 'Принять предложение'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Победитель выбран */}
        {winner && order.status === 'selected' && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
            <p className="text-green-700 font-semibold">
              ✅ Вы выбрали {winner.tender_drivers?.name} за {winner.amount} ₾
            </p>
            <p className="text-green-600 text-sm mt-1">Исполнитель получил уведомление</p>
          </div>
        )}

        {/* Баннер подтверждения встречи */}
        {isOwner && order.meeting_time && !order.meeting_confirmed && order.status === 'selected' && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5">
            <p className="text-amber-800 font-semibold mb-1">📅 Исполнитель назначил время</p>
            <p className="text-2xl font-bold text-amber-900 my-2">
              {new Date(order.meeting_time).toLocaleString('ru-RU', {
                timeZone: 'Asia/Tbilisi',
                day: 'numeric', month: 'long',
                hour: '2-digit', minute: '2-digit',
              })}
            </p>
            <p className="text-amber-700 text-sm mb-4">Подтвердите что сможете принять исполнителя в это время</p>
            <div className="flex gap-3">
              <button
                onClick={() => respondToMeeting('confirm')}
                disabled={!!meetingAction}
                className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white font-semibold py-3 rounded-xl text-sm transition"
              >
                {meetingAction === 'confirming' ? '...' : '✅ Подтверждаю'}
              </button>
              <button
                onClick={() => respondToMeeting('decline')}
                disabled={!!meetingAction}
                className="flex-1 bg-red-100 hover:bg-red-200 disabled:bg-gray-100 text-red-700 font-semibold py-3 rounded-xl text-sm transition"
              >
                {meetingAction === 'declining' ? '...' : '❌ Не смогу'}
              </button>
            </div>
          </div>
        )}

        {/* Встреча подтверждена */}
        {isOwner && order.meeting_time && order.meeting_confirmed && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
            <p className="text-green-700 font-semibold">
              ✅ Встреча подтверждена —{' '}
              {new Date(order.meeting_time).toLocaleString('ru-RU', {
                timeZone: 'Asia/Tbilisi',
                day: 'numeric', month: 'long',
                hour: '2-digit', minute: '2-digit',
              })}
            </p>
          </div>
        )}

        {/* Баннер запроса номера от исполнителя */}
        {winner && isOwner && winner.contact_requested && !winner.contact_shared && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
            <p className="text-blue-800 font-semibold mb-1">📞 Исполнитель запрашивает ваш номер</p>
            <p className="text-blue-600 text-sm mb-3">
              {winner.tender_drivers?.name} хочет связаться с вами напрямую
            </p>
            <button
              onClick={shareContact}
              disabled={sharingContact}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              {sharingContact ? 'Отправляем...' : '📱 Поделиться номером'}
            </button>
          </div>
        )}

        {/* Подтверждение что номер передан */}
        {winner && isOwner && winner.contact_shared && (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-center">
            <p className="text-gray-600 text-sm">✅ Номер передан исполнителю</p>
          </div>
        )}

        {/* Чат с заказчиком — только после выбора исполнителя */}
        {driverInfo && ['selected', 'completed', 'in_progress'].includes(order.status) && (
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-semibold text-gray-800 mb-3">💬 Переписка с заказчиком</h2>
            <div className="flex flex-col gap-2 mb-3 max-h-64 overflow-y-auto">
              {messages.length === 0 && (
                <p className="text-gray-400 text-sm text-center py-4">Напишите заказчику — он получит уведомление</p>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender_role === 'driver' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                    m.sender_role === 'driver'
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {m.sender_role === 'client' && <span className="text-xs text-gray-400 block mb-0.5">Заказчик</span>}
                    {m.text}
                    {m.original_text && m.original_text !== m.text && (
                      <span className="block text-xs opacity-50 mt-0.5 italic">{m.original_text}</span>
                    )}
                    <span className="block text-xs opacity-60 mt-0.5 text-right">
                      {new Date(m.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {order.status !== 'completed' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !sendingMsg) sendChatMessage(); }}
                  placeholder="Написать заказчику..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-400"
                  disabled={sendingMsg}
                />
                <button
                  onClick={sendChatMessage}
                  disabled={sendingMsg || !chatInput.trim()}
                  className="bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white font-medium px-4 py-2.5 rounded-xl text-sm transition"
                >
                  →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Оценка исполнителя — только после завершения, только клиенту */}
        {isOwner && order.status === 'completed' && winner && !ratingSubmitted && (
          <div className="bg-white rounded-2xl shadow p-5 text-center">
            <p className="font-semibold text-gray-800 mb-1">⭐ Как сработал исполнитель?</p>
            <p className="text-gray-400 text-sm mb-4">Оценка помогает другим клиентам выбрать лучшего</p>
            <div className="flex justify-center gap-3">
              {[1, 2, 3, 4, 5].map(s => (
                <button
                  key={s}
                  onClick={() => submitRating(s)}
                  className={`text-3xl transition-transform hover:scale-125 ${rating && s <= rating ? 'opacity-100' : 'opacity-40'}`}
                >
                  ⭐
                </button>
              ))}
            </div>
          </div>
        )}

        {ratingSubmitted && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
            <p className="text-green-700 font-medium">{'⭐'.repeat(rating ?? 5)} Спасибо за оценку!</p>
          </div>
        )}

        {/* Секция вопросов и ответов */}
        {(isOwner || driverInfo) && (
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-semibold text-gray-800 mb-4">Вопросы и ответы</h2>

            {questions.length === 0 && (
              <p className="text-gray-400 text-sm text-center py-3">Вопросов пока нет</p>
            )}

            <div className="space-y-4 mb-4">
              {questions.map((q) => {
                const driverName = Array.isArray(q.tender_drivers)
                  ? q.tender_drivers[0]?.name
                  : q.tender_drivers?.name;
                return (
                  <div key={q.id} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="text-gray-400 text-xs mt-0.5">❓</span>
                      <div className="flex-1">
                        <p className="text-sm text-gray-800">
                          {q.question_translated?.ru ?? q.question_translated?.ka ?? q.question_translated?.en ?? q.question_original}
                        </p>
                        {driverName && (
                          <p className="text-xs text-gray-400 mt-0.5">{driverName}</p>
                        )}
                      </div>
                      {q.answered_by === 'ai' && (
                        <span className="text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full">AI</span>
                      )}
                    </div>

                    {q.answer_original ? (
                      <div className="ml-5 bg-gray-50 rounded-lg p-3">
                        <p className="text-sm text-gray-700">💬 {
                          driverInfo?.lang && q.answer_translated?.[driverInfo.lang]
                            ? q.answer_translated[driverInfo.lang]
                            : q.answer_original
                        }</p>
                      </div>
                    ) : isOwner ? (
                      <div className="ml-5 mt-2 flex gap-2">
                        <input
                          type="text"
                          value={answerText[q.id] ?? ''}
                          onChange={(e) => setAnswerText(prev => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Ваш ответ..."
                          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-green-400"
                          onKeyDown={(e) => { if (e.key === 'Enter') submitAnswer(q.id); }}
                        />
                        <button
                          onClick={() => submitAnswer(q.id)}
                          disabled={answeringId === q.id || !answerText[q.id]?.trim()}
                          className="bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                        >
                          {answeringId === q.id ? '...' : 'Ответить'}
                        </button>
                      </div>
                    ) : (
                      <p className="ml-5 text-xs text-gray-400 italic">Ожидаем ответа клиента</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Форма нового вопроса — только для исполнителя */}
            {driverInfo && !isOwner && order.status === 'bidding' && (
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Задать вопрос клиенту..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-400"
                  onKeyDown={(e) => { if (e.key === 'Enter') askQuestion(); }}
                />
                <button
                  onClick={askQuestion}
                  disabled={askingQuestion || !newQuestion.trim()}
                  className="bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white font-medium px-4 py-2.5 rounded-xl text-sm transition"
                >
                  {askingQuestion ? '...' : 'Спросить'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Не владелец и не исполнитель — подсказка */}
        {!isOwner && !driverInfo && (
          <p className="text-center text-xs text-gray-400">
            Авторизуйтесь через WhatsApp чтобы управлять заявкой
          </p>
        )}
      </div>

      {/* AI Advisor — плавающая кнопка + чат */}
      {(isOwner || driverInfo) && (
        <div className="fixed bottom-5 right-5 z-50">
          {/* Чат */}
          {advisorOpen && (
            <div className="mb-3 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
              style={{ maxHeight: '70vh' }}>
              {/* Шапка */}
              <div className="bg-gradient-to-r from-green-500 to-green-600 px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-white font-semibold text-sm">
                    {isOwner ? '🧠 Советник заказчика' : '🧠 Советник исполнителя'}
                  </p>
                  <p className="text-green-100 text-xs">Спросите что угодно по этому заказу</p>
                </div>
                <button onClick={() => setAdvisorOpen(false)} className="text-white opacity-70 hover:opacity-100 text-lg">✕</button>
              </div>

              {/* Стартовые подсказки */}
              {advisorMessages.length === 0 && (
                <div className="p-3 space-y-1.5">
                  {(isOwner
                    ? ['Как выбрать лучшее предложение?', 'Какие вопросы задать исполнителю?', 'Цена адекватная?']
                    : ['Стоит ли брать этот заказ?', 'Какую цену поставить?', 'Что уточнить у клиента?']
                  ).map(hint => (
                    <button
                      key={hint}
                      onClick={() => { setAdvisorInput(hint); }}
                      className="w-full text-left text-xs bg-gray-50 hover:bg-green-50 text-gray-600 hover:text-green-700 px-3 py-2 rounded-xl transition"
                    >
                      {hint}
                    </button>
                  ))}
                </div>
              )}

              {/* История */}
              <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2" style={{ minHeight: 0 }}>
                {advisorMessages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-3 py-2 rounded-xl text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {m.role === 'ai' && <span className="text-xs text-gray-400 block mb-1">🧠 AI советник</span>}
                      {m.text}
                    </div>
                  </div>
                ))}
                {advisorLoading && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 px-3 py-2 rounded-xl text-sm text-gray-500 animate-pulse">
                      Думаю...
                    </div>
                  </div>
                )}
              </div>

              {/* Ввод */}
              <div className="border-t p-2 flex gap-2">
                <input
                  type="text"
                  value={advisorInput}
                  onChange={e => setAdvisorInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !advisorLoading) askAdvisor(); }}
                  placeholder="Ваш вопрос..."
                  className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-green-400"
                  disabled={advisorLoading}
                />
                <button
                  onClick={askAdvisor}
                  disabled={advisorLoading || !advisorInput.trim()}
                  className="bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white px-3 py-2 rounded-xl transition text-sm font-medium"
                >
                  →
                </button>
              </div>
            </div>
          )}

          {/* Кнопка открытия */}
          <button
            onClick={() => setAdvisorOpen(v => !v)}
            className="w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-full shadow-lg flex items-center justify-center text-2xl transition-all active:scale-95"
            title="AI советник"
          >
            {advisorOpen ? '✕' : '🧠'}
          </button>
        </div>
      )}
    </div>
  );
}
