'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus =
  | 'new' | 'bidding' | 'selected' | 'renegotiation'
  | 'completed' | 'canceled' | 'sos';

interface Driver {
  id: string;
  name: string;
  vehicle_info: string | null;
  rating: number;
}

interface Bid {
  id: string;
  order_id: string;
  driver_id: string;
  amount: number;
  comment: string | null;
  status: string;
  created_at: string;
  tender_drivers: Driver | null;
}

interface LocalizedText { ru: string; ka: string; en: string; }
interface FaqEntry {
  question: LocalizedText;
  answer: LocalizedText | null;
}

interface Order {
  id: string;
  token: string;
  status: OrderStatus;
  cargo_description: string | null;
  address_from: string;
  address_to: string;
  scheduled_at: string | null;
  notes: string | null;
  client_name: string;
  client_phone: string | null;
  renegotiation_amount: number | null;
  client_budget: number | null;
  media_urls: string[] | null;
  category: string | null;
  executor_id: string | null;
  localized_description: LocalizedText | null;
  dynamic_faq: FaqEntry[] | null;
  ai_processing_done?: boolean | null;
  tender_bids: Bid[];
}

// ─── Main component ───────────────────────────────────────────────────────────

// Detect browser language → map to ru/ka/en
function detectLang(): 'ru' | 'ka' | 'en' {
  if (typeof navigator === 'undefined') return 'ru';
  const lang = navigator.language.toLowerCase();
  if (lang.startsWith('ka')) return 'ka';
  if (lang.startsWith('ru')) return 'ru';
  return 'en';
}

interface ClientQuestion {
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

export default function TenderOrderClient({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingBidId, setAcceptingBidId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [uiLang, setUiLang] = useState<'ru' | 'ka' | 'en'>('ru');
  const [faqAnswer, setFaqAnswer] = useState<{ index: number; text: string } | null>(null);
  const [sendingAnswer, setSendingAnswer] = useState(false);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [answerText, setAnswerText] = useState<Record<string, string>>({});
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ id: string; sender_role: string; text: string; original_text?: string; created_at: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/tender/order/${token}`);
      if (!res.ok) { setError('Заказ не найден или ссылка недействительна.'); return; }
      const json = await res.json();
      const data: Order = json.order;
      setOrder(data);
      setBids((data.tender_bids ?? []).filter((b) => b.amount > 0));
      // Загружаем вопросы от исполнителей
      const qRes = await fetch(`/api/questions/list?order_id=${data.id}&role=client`);
      if (qRes.ok) {
        const qData = await qRes.json();
        setQuestions(qData.questions ?? []);
      }
      // Загружаем сообщения чата (после выбора исполнителя)
      if (['selected', 'completed', 'in_progress'].includes(data.status)) {
        const mRes = await fetch(`/api/messages/list?order_id=${data.id}&viewer_role=client`);
        if (mRes.ok) {
          const mData = await mRes.json();
          setMessages(mData.messages ?? []);
        }
      }
    } catch {
      setError('Ошибка загрузки. Попробуйте обновить страницу.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const sendMessage = async () => {
    if (!chatInput.trim() || !order) return;
    setSendingMsg(true);
    const text = chatInput.trim();
    setChatInput('');
    try {
      await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order.id, sender_role: 'client', sender_id: order.client_phone ?? 'client', text }),
      });
      // Оптимистичное обновление
      setMessages(prev => [...prev, { id: Date.now().toString(), sender_role: 'client', text, created_at: new Date().toISOString() }]);
    } finally {
      setSendingMsg(false);
    }
  };

  const submitAnswer = async (questionId: string) => {
    const answer = answerText[questionId];
    if (!answer?.trim()) return;
    setAnsweringId(questionId);
    try {
      const res = await fetch('/api/questions/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question_id: questionId, answer: answer.trim(), lang: uiLang }),
      });
      if (res.ok) {
        setAnswerText(prev => ({ ...prev, [questionId]: '' }));
        fetchOrder();
      }
    } finally {
      setAnsweringId(null);
    }
  };

  useEffect(() => { fetchOrder(); setUiLang(detectLang()); }, [fetchOrder]);

  // Realtime
  useEffect(() => {
    if (!order) return;
    const channel = supabaseBrowser
      .channel(`order-${order.id}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'tender_bids',
        filter: `order_id=eq.${order.id}`,
      }, async (payload) => {
        const changed = payload.new as Omit<Bid, 'tender_drivers'>;
        if (!changed?.id || changed.amount <= 0) return;
        const { data: driverData } = await supabaseBrowser
          .from('tender_drivers').select('id, name, vehicle_info, rating')
          .eq('id', changed.driver_id).single();
        const fullBid: Bid = { ...(changed as Bid), tender_drivers: driverData ?? null };
        setBids((prev) => {
          const idx = prev.findIndex((b) => b.id === fullBid.id);
          if (idx !== -1) { const u = [...prev]; u[idx] = fullBid; return u; }
          return [...prev, fullBid];
        });
      })
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'tender_orders',
        filter: `id=eq.${order.id}`,
      }, (payload) => {
        setOrder((prev) => prev ? { ...prev, ...(payload.new as Partial<Order>) } : prev);
      })
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'order_messages',
        filter: `order_id=eq.${order.id}`,
      }, (payload) => {
        const m = payload.new as { id: string; sender_role: string; text: string; created_at: string };
        setMessages(prev => {
          // не дублируем оптимистичные сообщения клиента
          if (m.sender_role === 'client' && prev.some(p => p.text === m.text && p.id === Date.now().toString())) return prev;
          if (prev.some(p => p.id === m.id)) return prev;
          return [...prev, m];
        });
      })
      .subscribe();
    return () => { supabaseBrowser.removeChannel(channel); };
  }, [order?.id]);

  const handleAccept = async (bid: Bid) => {
    setAcceptingBidId(bid.id);
    try {
      const res = await fetch('/api/tender/accept-bid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order!.id, bid_id: bid.id }),
      });
      if (!res.ok) alert('Не удалось выбрать исполнителя. Попробуйте ещё раз.');
    } catch { alert('Ошибка сети.'); }
    finally { setAcceptingBidId(null); }
  };

  const handleComplete = async () => {
    if (!order) return;
    setCompleting(true);
    try {
      const res = await fetch('/api/tender/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order.id }),
      });
      if (!res.ok) alert('Ошибка. Попробуйте ещё раз.');
    } catch { alert('Ошибка сети.'); }
    finally { setCompleting(false); }
  };

  const handleRenegotiation = async (accepted: boolean) => {
    if (!order) return;
    await fetch('/api/tender/renegotiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: order.id, accepted }),
    });
  };

  const handleFaqAnswer = async (index: number) => {
    if (!order || !faqAnswer || sendingAnswer) return;
    setSendingAnswer(true);
    try {
      await fetch('/api/tender/faq', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: order.id,
          index,
          answer: faqAnswer.text,
          lang: uiLang,
        }),
      });
      setFaqAnswer(null);
      fetchOrder();
    } catch { /* silent */ }
    finally { setSendingAnswer(false); }
  };

  // ─── States ───────────────────────────────────────────────────────────────

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="text-5xl mb-3 animate-pulse">⏳</div>
        <p className="text-gray-500">Загружаем заказ…</p>
      </div>
    </div>
  );

  if (error || !order) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="bg-white rounded-3xl shadow-sm border border-red-100 p-8 text-center max-w-sm w-full">
        <div className="text-4xl mb-3">🔒</div>
        <p className="text-gray-700 font-semibold">{error ?? 'Заказ не найден'}</p>
        <p className="text-gray-400 text-sm mt-2">Проверьте ссылку или обратитесь к менеджеру</p>
      </div>
    </div>
  );

  const activeBids = bids.filter((b) => b.status !== 'withdrawn');
  const isSelectable = order.status === 'bidding';
  const isSelected = order.status === 'selected';

  // Описание задачи — приоритет cargo_description, fallback address
  const taskTitle = order.cargo_description
    ?? (order.address_from !== '-' ? `${order.address_from} → ${order.address_to}` : 'Заказ');

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Попап форс-мажора ─────────────────────────────────────────────── */}
      {order.status === 'renegotiation' && order.renegotiation_amount && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Исполнитель просит изменить цену</h2>
            <p className="text-gray-500 text-sm mb-4">На месте оказалось больше работы, чем ожидалось.</p>
            <p className="text-4xl font-extrabold text-orange-500 my-4">{order.renegotiation_amount} ₾</p>
            <div className="flex gap-3 mt-2">
              <button onClick={() => handleRenegotiation(true)}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-2xl transition-colors">
                ✅ Согласен
              </button>
              <button onClick={() => handleRenegotiation(false)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-2xl transition-colors">
                ❌ Нет
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex items-center gap-3 shadow-sm">
        <span className="text-xl">🛠️</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">mushebi.ge</p>
          <p className="font-bold text-gray-900 text-sm truncate">Ваш заказ</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 flex flex-col gap-4">

        {/* ── Переключатель языка ───────────────────────────────────────── */}
        {order.localized_description && (
          <div className="flex gap-1 justify-end">
            {(['ru', 'ka', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setUiLang(l)}
                className={`text-xs px-2.5 py-1 rounded-full font-semibold transition-colors ${
                  uiLang === l ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}>
                {l === 'ru' ? 'RU' : l === 'ka' ? 'ქა' : 'EN'}
              </button>
            ))}
          </div>
        )}

        {/* ── Карточка задачи ───────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          {/* AI-обработанное описание или оригинал */}
          {order.localized_description ? (
            <div className="mb-3">
              <p className="text-lg font-bold text-gray-900 leading-snug">
                {order.localized_description[uiLang] ?? taskTitle}
              </p>
              {!order.ai_processing_done && (
                <p className="text-xs text-orange-400 mt-1 animate-pulse">🤖 AI обрабатывает…</p>
              )}
            </div>
          ) : (
            <p className="text-lg font-bold text-gray-900 leading-snug mb-3">{taskTitle}</p>
          )}

          <div className="flex flex-col gap-1.5 text-sm text-gray-600">
            {order.address_from !== '-' && order.address_to !== '-' && (
              <div className="flex gap-2">
                <span className="text-gray-400">📍</span>
                <span>{order.address_from} → {order.address_to}</span>
              </div>
            )}
            {order.scheduled_at && (
              <div className="flex gap-2">
                <span className="text-gray-400">📅</span>
                <span>{new Date(order.scheduled_at).toLocaleString('ru-RU', {
                  timeZone: 'Asia/Tbilisi', day: 'numeric', month: 'long',
                  hour: '2-digit', minute: '2-digit',
                })}</span>
              </div>
            )}
            {order.client_budget && (
              <div className="flex gap-2 items-center">
                <span className="text-gray-400">💰</span>
                <span className="font-medium text-orange-600">Бюджет: до {order.client_budget} ₾</span>
              </div>
            )}
            {order.notes && (
              <div className="flex gap-2">
                <span className="text-gray-400">📝</span>
                <span>{order.notes}</span>
              </div>
            )}
          </div>

          {/* Медиа-галерея */}
          {order.media_urls && order.media_urls.length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-gray-400 font-medium mb-2">📷 Прикреплённые материалы</p>
              <div className="grid grid-cols-3 gap-2">
                {order.media_urls.map((url, i) =>
                  url.match(/\.(mp4|mov|webm)$/i) ? (
                    <video key={i} src={url} controls
                      className="w-full h-28 object-cover rounded-2xl" />
                  ) : (
                    <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt=""
                        className="w-full h-28 object-cover rounded-2xl hover:opacity-90 transition-opacity" />
                    </a>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Dynamic FAQ ───────────────────────────────────────────────── */}
        {order.dynamic_faq && order.dynamic_faq.length > 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 text-sm mb-3">💬 Вопросы мастеров</h3>
            <div className="flex flex-col gap-3">
              {order.dynamic_faq.map((entry, i) => (
                <div key={i} className="text-sm">
                  <p className="text-gray-700 font-medium">
                    ❓ {entry.question[uiLang] ?? entry.question.ru}
                  </p>
                  {entry.answer ? (
                    <p className="text-gray-500 mt-1 pl-4 border-l-2 border-green-200">
                      ✅ {entry.answer[uiLang] ?? entry.answer.ru}
                    </p>
                  ) : (
                    <div className="mt-2 pl-4">
                      {faqAnswer?.index === i ? (
                        <div className="flex gap-2">
                          <input
                            type="text" value={faqAnswer.text} autoFocus
                            onChange={(e) => setFaqAnswer({ index: i, text: e.target.value })}
                            placeholder="Ваш ответ…"
                            className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-orange-400"
                          />
                          <button onClick={() => handleFaqAnswer(i)} disabled={sendingAnswer}
                            className="bg-orange-500 text-white text-xs font-bold px-3 py-2 rounded-xl disabled:bg-gray-200">
                            {sendingAnswer ? '…' : 'OK'}
                          </button>
                          <button onClick={() => setFaqAnswer(null)}
                            className="text-gray-400 text-xs px-2">✕</button>
                        </div>
                      ) : (
                        <button onClick={() => setFaqAnswer({ index: i, text: '' })}
                          className="text-orange-500 text-xs font-semibold hover:underline">
                          Ответить
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── После выбора: контакт исполнителя ─────────────────────────── */}
        {isSelected && (
          <div className="bg-green-50 border border-green-200 rounded-3xl p-5">
            <p className="font-bold text-green-800 text-lg mb-1">✅ Исполнитель выбран!</p>
            {order.client_phone && (
              <p className="text-green-700 text-sm">Ожидайте звонка или свяжитесь сами: <strong>{order.client_phone}</strong></p>
            )}
            <div className="flex flex-col gap-2 mt-4">
              <button
                onClick={handleComplete}
                disabled={completing}
                className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-bold py-3 rounded-2xl transition-colors text-sm"
              >
                {completing ? '…' : '🎉 Работа завершена'}
              </button>
            </div>
          </div>
        )}

        {/* ── Чат с исполнителем ────────────────────────────────────────── */}
        {['selected', 'completed', 'in_progress'].includes(order.status) && (
          <div className="bg-white rounded-3xl border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 text-sm mb-3">💬 Переписка с исполнителем</h3>
            <div className="flex flex-col gap-2 mb-3 max-h-64 overflow-y-auto">
              {messages.length === 0 && (
                <p className="text-gray-400 text-sm text-center py-4">Напишите исполнителю — он получит уведомление в Telegram</p>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender_role === 'client' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                    m.sender_role === 'client'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {m.sender_role === 'driver' && <span className="text-xs text-gray-400 block mb-0.5">Исполнитель</span>}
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
                  onKeyDown={(e) => { if (e.key === 'Enter' && !sendingMsg) sendMessage(); }}
                  placeholder="Написать исполнителю..."
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-orange-400"
                  disabled={sendingMsg}
                />
                <button
                  onClick={sendMessage}
                  disabled={sendingMsg || !chatInput.trim()}
                  className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-bold px-4 py-2 rounded-xl text-sm transition"
                >
                  →
                </button>
              </div>
            )}
          </div>
        )}

        {order.status === 'completed' && (
          <div className="bg-blue-50 border border-blue-100 rounded-3xl p-5 text-center">
            <div className="text-4xl mb-2">🎉</div>
            <p className="font-bold text-blue-800">Заказ завершён!</p>
            <p className="text-blue-600 text-sm mt-1">Спасибо, что воспользовались mushebi.ge</p>
          </div>
        )}

        {/* ── Вопросы от исполнителей ───────────────────────────────────── */}
        {questions.length > 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 text-sm mb-3">❓ Вопросы исполнителей</h3>
            <div className="flex flex-col gap-4">
              {questions.map((q) => {
                const driverName = Array.isArray(q.tender_drivers)
                  ? q.tender_drivers[0]?.name
                  : q.tender_drivers?.name;
                const questionText = q.question_translated?.[uiLang] ?? q.question_translated?.ru ?? q.question_translated?.ka ?? q.question_translated?.en ?? q.question_original;
                return (
                  <div key={q.id} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="text-gray-400 text-xs mt-0.5">❓</span>
                      <div className="flex-1">
                        <p className="text-sm text-gray-800">{questionText}</p>
                        {driverName && <p className="text-xs text-gray-400 mt-0.5">{driverName}</p>}
                      </div>
                    </div>
                    {q.answer_original ? (
                      <div className="ml-5 bg-gray-50 rounded-lg p-3">
                        <p className="text-sm text-gray-700">💬 {q.answer_original}</p>
                      </div>
                    ) : (
                      <div className="ml-5 mt-2 flex gap-2">
                        <input
                          type="text"
                          value={answerText[q.id] ?? ''}
                          onChange={(e) => setAnswerText(prev => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Ваш ответ…"
                          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-orange-400"
                          onKeyDown={(e) => { if (e.key === 'Enter') submitAnswer(q.id); }}
                        />
                        <button
                          onClick={() => submitAnswer(q.id)}
                          disabled={answeringId === q.id || !answerText[q.id]?.trim()}
                          className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white text-sm font-bold px-4 py-2 rounded-xl transition"
                        >
                          {answeringId === q.id ? '…' : 'OK'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Лента предложений ─────────────────────────────────────────── */}
        <div>
          <h2 className="text-base font-bold text-gray-800 mb-3 px-1">
            {activeBids.length === 0
              ? '⏳ Ожидаем предложения мастеров…'
              : `💬 Предложения (${activeBids.length})`}
          </h2>

          {activeBids.length === 0 && (
            <div className="bg-white rounded-3xl border border-gray-100 p-8 text-center text-gray-400">
              <p className="text-sm">Мастера получили вашу заявку и скоро пришлют цены</p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {activeBids
              .sort((a, b) => a.amount - b.amount) // сортируем по цене (дешевле сверху)
              .map((bid) => (
                <BidCard
                  key={bid.id}
                  bid={bid}
                  isSelectable={isSelectable}
                  isAccepting={acceptingBidId === bid.id}
                  onAccept={() => handleAccept(bid)}
                  orderDescription={order.localized_description?.[uiLang] ?? order.cargo_description ?? taskTitle}
                  orderId={order.id}
                />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── BidCard ──────────────────────────────────────────────────────────────────

function BidCard({ bid, isSelectable, isAccepting, onAccept, orderDescription, orderId }: {
  bid: Bid;
  isSelectable: boolean;
  isAccepting: boolean;
  onAccept: () => void;
  orderDescription?: string;
  orderId?: string;
}) {
  const driver = bid.tender_drivers;
  const rating = Math.min(5, Math.max(0, Math.round(driver?.rating ?? 5)));
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const isWinner = bid.status === 'winner';

  const whatsappUrl = driver && isWinner && orderDescription && orderId
    ? `https://wa.me/?text=${encodeURIComponent(
        `Здравствуйте! Вы выбраны исполнителем заказа #${orderId.slice(0, 8).toUpperCase()}: ${orderDescription}. Свяжитесь с клиентом для уточнения деталей.`
      )}`
    : null;

  return (
    <div className={[
      'bg-white rounded-3xl border p-5 transition-shadow',
      isWinner ? 'border-green-300 ring-2 ring-green-200' : 'border-gray-100 hover:shadow-md',
    ].join(' ')}>
      <div className="flex items-start gap-4">
        {/* Аватар */}
        <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-2xl flex-shrink-0">
          🧑‍🔧
        </div>
        {/* Инфо */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-gray-900 truncate">
              {driver?.name ?? 'Мастер'}
              {isWinner && <span className="ml-2 text-green-600 text-sm">✅ Выбран</span>}
            </p>
            <span className="text-2xl font-extrabold text-gray-900 flex-shrink-0">{bid.amount} ₾</span>
          </div>
          <p className="text-orange-400 text-xs mt-0.5">{stars}</p>
          {driver?.vehicle_info && (
            <p className="text-gray-500 text-xs mt-0.5 truncate">{driver.vehicle_info}</p>
          )}
          {/* Комментарий мастера */}
          {bid.comment && (
            <p className="text-gray-600 text-sm mt-2 leading-relaxed bg-gray-50 rounded-xl px-3 py-2">
              &ldquo;{bid.comment}&rdquo;
            </p>
          )}
          <p className="text-gray-300 text-xs mt-2">
            {new Date(bid.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>

      {isSelectable && (
        <button
          onClick={onAccept}
          disabled={isAccepting}
          className="mt-4 w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-bold py-3 rounded-2xl transition-colors text-sm"
        >
          {isAccepting ? '…' : '👍 Выбрать этого мастера'}
        </button>
      )}

      {/* WhatsApp deep link для победителя */}
      {isWinner && whatsappUrl && (
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
          className="mt-3 flex items-center justify-center gap-2 w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-2xl transition-colors text-sm">
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          Написать в WhatsApp
        </a>
      )}
    </div>
  );
}

// ─── StatusBadge ─────────────────────────────────────────────────────────────

const STATUS_MAP: Record<OrderStatus, { label: string; cls: string }> = {
  new:           { label: 'Новый',              cls: 'bg-gray-100 text-gray-600' },
  bidding:       { label: '⚡ Принимаем заявки', cls: 'bg-orange-100 text-orange-700' },
  selected:      { label: '✅ Мастер выбран',    cls: 'bg-green-100 text-green-700' },
  renegotiation: { label: '⚠️ Пересмотр цены',  cls: 'bg-yellow-100 text-yellow-700' },
  completed:     { label: '🎉 Завершён',          cls: 'bg-blue-100 text-blue-700' },
  canceled:      { label: 'Отменён',             cls: 'bg-gray-100 text-gray-500' },
  sos:           { label: '🆘 SOS',              cls: 'bg-red-100 text-red-700' },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, cls } = STATUS_MAP[status] ?? STATUS_MAP.new;
  return <span className={`text-xs font-semibold px-3 py-1 rounded-full flex-shrink-0 ${cls}`}>{label}</span>;
}
