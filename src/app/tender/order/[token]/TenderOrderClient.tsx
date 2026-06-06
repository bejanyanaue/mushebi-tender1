'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus =
  | 'new'
  | 'bidding'
  | 'selected'
  | 'renegotiation'
  | 'completed'
  | 'canceled'
  | 'sos';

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
  status: string;
  created_at: string;
  tender_drivers: Driver | null;
}

interface Order {
  id: string;
  token: string;
  status: OrderStatus;
  address_from: string;
  address_to: string;
  cargo_description: string | null;
  workers_needed: number;
  vehicles_needed: number;
  scheduled_at: string | null;
  notes: string | null;
  client_name: string;
  client_phone: string | null;
  renegotiation_amount: number | null;
  media_urls: string[] | null;
  tender_bids: Bid[];
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TenderOrderClient({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingBidId, setAcceptingBidId] = useState<string | null>(null);

  // Первичная загрузка через наш безопасный API
  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/tender/order/${token}`);
      if (!res.ok) {
        setError('Заказ не найден или ссылка недействительна.');
        return;
      }
      const json = await res.json();
      const data: Order = json.order;
      setOrder(data);
      // Фильтруем placeholder-биды с нулевой ставкой (созданные при рассылке)
      setBids((data.tender_bids ?? []).filter((b) => b.amount > 0));
    } catch {
      setError('Ошибка загрузки данных. Попробуйте обновить страницу.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // Realtime подписка на tender_bids и tender_orders
  useEffect(() => {
    if (!order) return;

    const channel = supabaseBrowser
      .channel(`order-${order.id}`)
      // Новые и обновлённые ставки
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tender_bids',
          filter: `order_id=eq.${order.id}`,
        },
        async (payload) => {
          const changedBid = payload.new as Omit<Bid, 'tender_drivers'>;
          if (!changedBid?.id || changedBid.amount <= 0) return;

          // Realtime не даёт джойн — подтягиваем профиль водителя отдельно
          const { data: driverData } = await supabaseBrowser
            .from('tender_drivers')
            .select('id, name, vehicle_info, rating')
            .eq('id', changedBid.driver_id)
            .single();

          const fullBid: Bid = {
            ...(changedBid as Bid),
            tender_drivers: driverData ?? null,
          };

          setBids((prev) => {
            const exists = prev.findIndex((b) => b.id === fullBid.id);
            if (exists !== -1) {
              const updated = [...prev];
              updated[exists] = fullBid;
              return updated;
            }
            return [...prev, fullBid];
          });
        }
      )
      // Изменения статуса самого заказа (renegotiation, selected, и т.д.)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tender_orders',
          filter: `id=eq.${order.id}`,
        },
        (payload) => {
          const updated = payload.new as Partial<Order>;
          setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
        }
      )
      .subscribe();

    return () => {
      supabaseBrowser.removeChannel(channel);
    };
  }, [order?.id]);

  const handleAccept = async (bid: Bid) => {
    setAcceptingBidId(bid.id);
    try {
      const res = await fetch('/api/tender/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order!.id, bid_id: bid.id }),
      });
      if (!res.ok) {
        alert('Не удалось выбрать исполнителя. Попробуйте ещё раз.');
      }
    } catch {
      alert('Ошибка сети. Попробуйте ещё раз.');
    } finally {
      setAcceptingBidId(null);
    }
  };

  const handleRenegotiation = async (accepted: boolean) => {
    if (!order) return;
    const res = await fetch('/api/tender/renegotiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: order.id, accepted }),
    });
    if (!res.ok) alert('Ошибка. Обратитесь к менеджеру.');
  };

  // ─── Render states ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500 text-lg">Загружаем ваш заказ…</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-red-500 text-lg">{error ?? 'Заказ не найден.'}</p>
      </div>
    );
  }

  const activeBids = bids.filter((b) => b.status !== 'withdrawn');
  const isSelectable = order.status === 'bidding';

  return (
    <div className="min-h-screen bg-gray-50 relative">

      {/* ── Попап форс-мажора (renegotiation) ─────────────────────────────── */}
      {order.status === 'renegotiation' && order.renegotiation_amount && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              Исполнитель просит пересмотреть цену
            </h2>
            <p className="text-gray-600 mb-2">
              На месте оказалось больше работы, чем планировалось.
            </p>
            <p className="text-3xl font-bold text-orange-500 my-4">
              {order.renegotiation_amount} ₾
            </p>
            <p className="text-gray-500 text-sm mb-6">
              Вы можете согласиться или отказаться — в этом случае заказ перейдёт к менеджеру.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handleRenegotiation(true)}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                ✅ Согласен
              </button>
              <button
                onClick={() => handleRenegotiation(false)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                ❌ Не согласен
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Шапка заказа ───────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 py-6 shadow-sm">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">🚛</span>
            <div>
              <h1 className="text-xl font-bold text-gray-900">mushebi.ge — Ваш тендер</h1>
              <StatusBadge status={order.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-sm text-gray-700">
            <Row icon="📍" label="Откуда" value={order.address_from} />
            <Row icon="🏁" label="Куда" value={order.address_to} />
            {order.cargo_description && (
              <Row icon="📦" label="Груз" value={order.cargo_description} />
            )}
            <Row icon="👷" label="Грузчиков" value={String(order.workers_needed)} />
            <Row icon="🚐" label="Машин" value={String(order.vehicles_needed)} />
            {order.scheduled_at && (
              <Row
                icon="📅"
                label="Время"
                value={new Date(order.scheduled_at).toLocaleString('ru-RU', {
                  timeZone: 'Asia/Tbilisi',
                  day: 'numeric',
                  month: 'long',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              />
            )}
            {order.notes && <Row icon="📝" label="Примечания" value={order.notes} />}

          {/* Медиа-галерея */}
          {order.media_urls && order.media_urls.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-gray-500 mb-2">📷 Фото/видео груза:</p>
              <div className="grid grid-cols-3 gap-2">
                {order.media_urls.map((url, i) => (
                  url.match(/\.(mp4|mov|webm)$/i) ? (
                    <video
                      key={i}
                      src={url}
                      controls
                      className="w-full h-24 object-cover rounded-lg"
                    />
                  ) : (
                    <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="w-full h-24 object-cover rounded-lg hover:opacity-80 transition-opacity" />
                    </a>
                  )
                ))}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* ── Список ставок ──────────────────────────────────────────────────── */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          {activeBids.length === 0
            ? 'Ожидаем предложения от исполнителей…'
            : `Предложения исполнителей (${activeBids.length})`}
        </h2>

        {activeBids.length === 0 && (
          <div className="flex flex-col items-center py-12 text-gray-400">
            <span className="text-5xl mb-3 animate-pulse">⏳</span>
            <p>Исполнители скоро пришлют свои цены</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {activeBids.map((bid) => (
            <BidCard
              key={bid.id}
              bid={bid}
              isSelectable={isSelectable}
              isAccepting={acceptingBidId === bid.id}
              onAccept={() => handleAccept(bid)}
            />
          ))}
        </div>

        {order.status === 'selected' && order.client_phone && (
          <div className="mt-6 bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
            <p className="text-green-700 font-semibold text-lg">✅ Исполнитель выбран!</p>
            <p className="text-green-600 text-sm mt-1">
              Исполнитель свяжется с вами по номеру {order.client_phone}
            </p>
          </div>
        )}

        {order.status === 'completed' && (
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center">
            <p className="text-blue-700 font-semibold text-lg">🎉 Заказ выполнен!</p>
            <p className="text-blue-600 text-sm mt-1">Спасибо, что воспользовались mushebi.ge</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function BidCard({
  bid,
  isSelectable,
  isAccepting,
  onAccept,
}: {
  bid: Bid;
  isSelectable: boolean;
  isAccepting: boolean;
  onAccept: () => void;
}) {
  const driver = bid.tender_drivers;
  const rating = driver?.rating ?? 5;
  const stars = '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center gap-4 transition-shadow hover:shadow-md">
      <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-2xl flex-shrink-0">
        🧑‍💼
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate">
          {driver?.name ?? 'Исполнитель'}
        </p>
        <p className="text-orange-400 text-sm">{stars}</p>
        {driver?.vehicle_info && (
          <p className="text-gray-500 text-xs mt-0.5 truncate">{driver.vehicle_info}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        <span className="text-2xl font-bold text-gray-900">{bid.amount} ₾</span>
        {isSelectable && (
          <button
            onClick={onAccept}
            disabled={isAccepting}
            className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors whitespace-nowrap"
          >
            {isAccepting ? '…' : '👍 Выбрать'}
          </button>
        )}
        {bid.status === 'winner' && (
          <span className="text-green-600 text-sm font-semibold">✅ Выбран</span>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, { label: string; className: string }> = {
    new:          { label: 'Новый',              className: 'bg-gray-100 text-gray-600' },
    bidding:      { label: '⚡ Идёт аукцион',    className: 'bg-orange-100 text-orange-700' },
    selected:     { label: '✅ Исполнитель выбран', className: 'bg-green-100 text-green-700' },
    renegotiation:{ label: '⚠️ Пересмотр цены', className: 'bg-yellow-100 text-yellow-700' },
    completed:    { label: '🎉 Выполнен',         className: 'bg-blue-100 text-blue-700' },
    canceled:     { label: 'Отменён',             className: 'bg-red-100 text-red-600' },
    sos:          { label: '🆘 Требует внимания', className: 'bg-red-100 text-red-700' },
  };
  const { label, className } = map[status] ?? map.new;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${className}`}>
      {label}
    </span>
  );
}

function Row({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span>{icon}</span>
      <span className="text-gray-500 min-w-[80px]">{label}:</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
