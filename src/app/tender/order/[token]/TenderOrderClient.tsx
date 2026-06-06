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
  media_urls: string[] | null;
  category: string | null;
  executor_id: string | null;
  tender_bids: Bid[];
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function TenderOrderClient({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingBidId, setAcceptingBidId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/tender/order/${token}`);
      if (!res.ok) { setError('Заказ не найден или ссылка недействительна.'); return; }
      const json = await res.json();
      const data: Order = json.order;
      setOrder(data);
      setBids((data.tender_bids ?? []).filter((b) => b.amount > 0));
    } catch {
      setError('Ошибка загрузки. Попробуйте обновить страницу.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchOrder(); }, [fetchOrder]);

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

        {/* ── Карточка задачи ───────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          <p className="text-lg font-bold text-gray-900 leading-snug mb-3">{taskTitle}</p>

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

        {/* ── После выбора: контакт исполнителя ─────────────────────────── */}
        {isSelected && (
          <div className="bg-green-50 border border-green-200 rounded-3xl p-5">
            <p className="font-bold text-green-800 text-lg mb-1">✅ Исполнитель выбран!</p>
            {order.client_phone && (
              <p className="text-green-700 text-sm">Ожидайте звонка или свяжитесь сами: <strong>{order.client_phone}</strong></p>
            )}
            <button
              onClick={handleComplete}
              disabled={completing}
              className="mt-4 w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-bold py-3 rounded-2xl transition-colors text-sm"
            >
              {completing ? '…' : '🎉 Работа завершена'}
            </button>
          </div>
        )}

        {order.status === 'completed' && (
          <div className="bg-blue-50 border border-blue-100 rounded-3xl p-5 text-center">
            <div className="text-4xl mb-2">🎉</div>
            <p className="font-bold text-blue-800">Заказ завершён!</p>
            <p className="text-blue-600 text-sm mt-1">Спасибо, что воспользовались mushebi.ge</p>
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
                />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── BidCard ──────────────────────────────────────────────────────────────────

function BidCard({ bid, isSelectable, isAccepting, onAccept }: {
  bid: Bid;
  isSelectable: boolean;
  isAccepting: boolean;
  onAccept: () => void;
}) {
  const driver = bid.tender_drivers;
  const rating = Math.min(5, Math.max(0, Math.round(driver?.rating ?? 5)));
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const isWinner = bid.status === 'winner';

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
