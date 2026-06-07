'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

// ─── Types ────────────────────────────────────────────────────────────────────

interface LocalizedText { ru: string; ka: string; en: string; }
interface FaqEntry {
  question: LocalizedText;
  answer: LocalizedText | null;
}

interface Order {
  id: string;
  token: string;
  status: string;
  cargo_description: string | null;
  address_from: string;
  address_to: string;
  scheduled_at: string | null;
  notes: string | null;
  category: string;
  media_urls: string[] | null;
  created_at: string;
  localized_description: LocalizedText | null;
  dynamic_faq: FaqEntry[] | null;
}

interface BidModal {
  orderId: string;
  title: string;
}

// ─── Category labels ──────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  general:     'Грузоперевозки',
  moving:      'Переезды',
  cleaning:    'Уборка',
  repair:      'Ремонт',
  electrician: 'Электрика',
  plumber:     'Сантехника',
  assembly:    'Сборка мебели',
};

// ─── Main component ───────────────────────────────────────────────────────────

export default function DashboardClient({
  driverId, driverName, specialization, driverLanguage,
}: {
  driverId: string;
  driverName: string;
  specialization: string;
  driverLanguage: 'ru' | 'ka' | 'en';
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAll, setFilterAll] = useState(false);
  const [bidModal, setBidModal] = useState<BidModal | null>(null);
  const [myBidIds, setMyBidIds] = useState<Set<string>>(new Set());

  const fetchOrders = useCallback(async () => {
    const { data } = await supabaseBrowser
      .from('tender_orders')
      .select('id, token, status, cargo_description, address_from, address_to, scheduled_at, notes, category, media_urls, created_at, localized_description, dynamic_faq')
      .eq('status', 'bidding')
      .order('created_at', { ascending: false });

    setOrders(data ?? []);
    setLoading(false);
  }, []);

  // Загружаем свои ставки, чтобы показать «уже откликнулся»
  const fetchMyBids = useCallback(async () => {
    const { data } = await supabaseBrowser
      .from('tender_bids')
      .select('order_id')
      .eq('driver_id', driverId)
      .neq('status', 'withdrawn');

    setMyBidIds(new Set((data ?? []).map((b) => b.order_id)));
  }, [driverId]);

  useEffect(() => {
    fetchOrders();
    fetchMyBids();
  }, [fetchOrders, fetchMyBids]);

  // Realtime: новые заказы и закрытые
  useEffect(() => {
    const channel = supabaseBrowser
      .channel('dashboard-orders')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'tender_orders',
      }, () => { fetchOrders(); })
      .subscribe();
    return () => { supabaseBrowser.removeChannel(channel); };
  }, [fetchOrders]);

  const handleLogout = async () => {
    await fetch('/api/auth/driver/me', { method: 'DELETE' });
    router.push('/tender/login');
  };

  const visibleOrders = filterAll
    ? orders
    : orders.filter((o) => o.category === specialization || o.category === 'general');

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex items-center gap-3 shadow-sm">
        <span className="text-xl">🛠️</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">mushebi.ge</p>
          <p className="font-bold text-gray-900 text-sm truncate">Биржа заказов</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 hidden sm:block">{driverName}</span>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors px-2 py-1"
          >
            Выйти
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 flex flex-col gap-4">

        {/* Filter toggle */}
        <div className="flex items-center gap-3">
          <p className="text-sm text-gray-600 flex-1">
            {filterAll
              ? 'Все категории'
              : `Моя специализация: ${CATEGORY_LABELS[specialization] ?? specialization}`}
          </p>
          <button
            onClick={() => setFilterAll(!filterAll)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
              filterAll
                ? 'bg-orange-100 text-orange-700'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            {filterAll ? '🔍 По специализации' : 'Показать все'}
          </button>
        </div>

        {loading && (
          <div className="text-center py-16">
            <div className="text-4xl mb-3 animate-pulse">⏳</div>
            <p className="text-gray-400 text-sm">Загрузка заказов…</p>
          </div>
        )}

        {!loading && visibleOrders.length === 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center text-gray-400">
            <p className="text-3xl mb-3">📭</p>
            <p className="text-sm">Сейчас нет активных заказов</p>
            <p className="text-xs mt-1">Новые заказы появятся автоматически</p>
          </div>
        )}

        <div className="flex flex-col gap-4">
          {visibleOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              alreadyBid={myBidIds.has(order.id)}
              driverLang={driverLanguage}
              onBid={() => setBidModal({
                orderId: order.id,
                title: order.localized_description?.[driverLanguage]
                  ?? order.cargo_description
                  ?? `${order.address_from} → ${order.address_to}`,
              })}
            />
          ))}
        </div>
      </div>

      {/* Bid Modal */}
      {bidModal && (
        <BidModalSheet
          orderId={bidModal.orderId}
          title={bidModal.title}
          driverId={driverId}
          onClose={() => setBidModal(null)}
          onSuccess={() => {
            setMyBidIds((prev) => new Set([...prev, bidModal.orderId]));
            setBidModal(null);
          }}
        />
      )}
    </div>
  );
}

// ─── OrderCard ────────────────────────────────────────────────────────────────

function OrderCard({ order, alreadyBid, onBid, driverLang }: {
  order: Order;
  alreadyBid: boolean;
  onBid: () => void;
  driverLang: 'ru' | 'ka' | 'en';
}) {
  const [askingQuestion, setAskingQuestion] = useState(false);
  const [question, setQuestion] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [asked, setAsked] = useState(false);

  const rawTitle = order.cargo_description ?? `${order.address_from} → ${order.address_to}`;
  const title = order.localized_description?.[driverLang] ?? rawTitle;

  const handleAskQuestion = async () => {
    if (!question.trim()) return;
    setAskLoading(true);
    try {
      await fetch('/api/tender/faq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order.id, question, lang: driverLang }),
      });
      setAsked(true);
      setAskingQuestion(false);
      setQuestion('');
    } catch { /* silent */ }
    finally { setAskLoading(false); }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-3">
        <p className="font-bold text-gray-900 leading-snug">{title}</p>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 flex-shrink-0">
          {CATEGORY_LABELS[order.category] ?? order.category}
        </span>
      </div>

      <div className="flex flex-col gap-1.5 text-sm text-gray-500 mb-4">
        {order.address_from !== '-' && order.address_to !== '-' && (
          <div className="flex gap-2">
            <span>📍</span>
            <span>{order.address_from} → {order.address_to}</span>
          </div>
        )}
        {order.scheduled_at && (
          <div className="flex gap-2">
            <span>📅</span>
            <span>{new Date(order.scheduled_at).toLocaleString('ru-RU', {
              timeZone: 'Asia/Tbilisi', day: 'numeric', month: 'short',
              hour: '2-digit', minute: '2-digit',
            })}</span>
          </div>
        )}
        {order.notes && (
          <div className="flex gap-2">
            <span>📝</span>
            <span>{order.notes}</span>
          </div>
        )}
        {order.media_urls && order.media_urls.length > 0 && (
          <div className="flex gap-2 text-blue-500">
            <span>📷</span>
            <span>{order.media_urls.length} фото/видео</span>
          </div>
        )}
      </div>

      {/* FAQ закрытые вопросы */}
      {order.dynamic_faq && order.dynamic_faq.filter(e => e.answer).length > 0 && (
        <div className="mb-4 flex flex-col gap-2">
          {order.dynamic_faq.filter(e => e.answer).map((entry, i) => (
            <div key={i} className="text-xs bg-blue-50 rounded-2xl px-3 py-2">
              <p className="text-blue-700 font-medium">❓ {entry.question[driverLang] ?? entry.question.ru}</p>
              <p className="text-blue-600 mt-0.5">✅ {entry.answer![driverLang] ?? entry.answer!.ru}</p>
            </div>
          ))}
        </div>
      )}

      {/* Задать вопрос */}
      {!alreadyBid && (
        <div className="mb-3">
          {askingQuestion ? (
            <div className="flex gap-2">
              <input type="text" value={question} autoFocus
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
                placeholder="Ваш вопрос клиенту…"
                className="flex-1 border border-gray-200 rounded-2xl px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
              <button onClick={handleAskQuestion} disabled={askLoading}
                className="bg-blue-500 text-white text-xs font-bold px-3 py-2 rounded-2xl disabled:bg-gray-200">
                {askLoading ? '…' : 'Спросить'}
              </button>
              <button onClick={() => setAskingQuestion(false)} className="text-gray-400 text-xs px-2">✕</button>
            </div>
          ) : asked ? (
            <p className="text-xs text-blue-500 font-medium">✉️ Вопрос отправлен клиенту</p>
          ) : (
            <button onClick={() => setAskingQuestion(true)}
              className="text-xs text-gray-400 hover:text-blue-500 transition-colors font-medium">
              ❓ Задать вопрос клиенту
            </button>
          )}
        </div>
      )}

      {alreadyBid ? (
        <div className="w-full bg-green-50 border border-green-200 text-green-700 font-semibold py-3 rounded-2xl text-sm text-center">
          ✅ Вы уже откликнулись
        </div>
      ) : (
        <button
          onClick={onBid}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-2xl transition-colors text-sm"
        >
          Откликнуться
        </button>
      )}
    </div>
  );
}

// ─── BidModalSheet ────────────────────────────────────────────────────────────

function BidModalSheet({ orderId, title, driverId, onClose, onSuccess }: {
  orderId: string;
  title: string;
  driverId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) { setError('Введите корректную сумму'); return; }

    setLoading(true);
    try {
      const res = await fetch('/api/tender/bid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId, driver_id: driverId, amount: parsed, comment: comment.trim() || null }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? 'Ошибка сервера');
        return;
      }
      onSuccess();
    } catch {
      setError('Ошибка сети. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl">
        <h2 className="font-bold text-gray-900 text-base mb-1">Ваше предложение</h2>
        <p className="text-gray-400 text-sm mb-5 line-clamp-2">{title}</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="relative">
            <input
              type="number" placeholder="Цена" required min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors pr-10"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₾</span>
          </div>
          <textarea
            placeholder="Комментарий (необязательно)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-orange-400 transition-colors resize-none"
          />

          {error && (
            <p className="text-red-600 text-xs px-1">{error}</p>
          )}

          <div className="flex gap-3 mt-1">
            <button
              type="button" onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-2xl transition-colors text-sm"
            >
              Отмена
            </button>
            <button
              type="submit" disabled={loading}
              className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-bold py-3 rounded-2xl transition-colors text-sm"
            >
              {loading ? '…' : 'Отправить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
