'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

interface Bid {
  id: string;
  driver_id: string;
  amount: number;
  comment: string | null;
  status: string;
  created_at: string;
  tender_drivers: { name: string } | null;
}

interface Order {
  id: string;
  token: string;
  status: string;
  cargo_description: string | null;
  client_phone: string | null;
  scheduled_at: string | null;
  notes: string | null;
  created_at: string;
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
  const [order, setOrder] = useState<Order | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [clientPhone, setClientPhone] = useState<string | null>(null);

  // Получаем телефон клиента из localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('wa_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        setClientPhone(parsed.phone ?? null);
      }
    } catch {}
  }, []);

  // Загружаем заказ
  useEffect(() => {
    if (!token) return;

    async function load() {
      const { data: orderData } = await supabaseBrowser
        .from('tender_orders')
        .select('id, token, status, cargo_description, client_phone, scheduled_at, notes, created_at')
        .eq('token', token)
        .single();

      if (!orderData) { setLoading(false); return; }
      setOrder(orderData);

      const { data: bidsData } = await supabaseBrowser
        .from('tender_bids')
        .select('id, driver_id, amount, comment, status, created_at, tender_drivers(name)')
        .eq('order_id', orderData.id)
        .neq('status', 'withdrawn')
        .gt('amount', 0)
        .order('amount', { ascending: true });

      setBids(normalizeBids(bidsData));
      setLoading(false);
    }

    load();
  }, [token]);

  // Realtime — обновляем ставки
  useEffect(() => {
    if (!order?.id) return;

    const channel = supabaseBrowser
      .channel(`order-bids-${order.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'tender_bids',
        filter: `order_id=eq.${order.id}`,
      }, async () => {
        const { data } = await supabaseBrowser
          .from('tender_bids')
          .select('id, driver_id, amount, comment, status, created_at, tender_drivers(name)')
          .eq('order_id', order.id)
          .neq('status', 'withdrawn')
          .gt('amount', 0)
          .order('amount', { ascending: true });
        setBids(normalizeBids(data));
      })
      .subscribe();

    return () => { supabaseBrowser.removeChannel(channel); };
  }, [order?.id]);

  async function acceptBid(bidId: string) {
    setAccepting(bidId);
    try {
      const res = await fetch('/api/tender/accept-bid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bid_id: bidId, order_token: token }),
      });
      if (res.ok) {
        setOrder(prev => prev ? { ...prev, status: 'selected' } : prev);
        setBids(prev => prev.map(b => ({
          ...b,
          status: b.id === bidId ? 'winner' : 'rejected',
        })));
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
            {order.cargo_description ?? 'Описание не указано'}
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

        {/* Не владелец — подсказка */}
        {!isOwner && (
          <p className="text-center text-xs text-gray-400">
            Авторизуйтесь через WhatsApp чтобы управлять заявкой
          </p>
        )}
      </div>
    </div>
  );
}
