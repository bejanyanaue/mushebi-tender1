'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';

interface Order {
  id: string;
  token: string;
  status: string;
  cargo_description: string | null;
  created_at: string;
  _bid_count?: number;
  _question_count?: number;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  bidding:     { label: '🟢 Приём предложений', color: 'text-green-600 bg-green-50' },
  selected:    { label: '✅ Исполнитель выбран', color: 'text-blue-600 bg-blue-50' },
  in_progress: { label: '🔄 В работе',           color: 'text-yellow-600 bg-yellow-50' },
  completed:   { label: '✅ Выполнено',           color: 'text-gray-500 bg-gray-100' },
  cancelled:   { label: '❌ Отменено',            color: 'text-red-500 bg-red-50' },
};

export default function MyOrdersPage() {
  const [phone, setPhone] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('wa_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        setPhone(parsed.phone ?? null);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!phone) { setLoading(false); return; }

    supabaseBrowser
      .from('tender_orders')
      .select('id, token, status, cargo_description, created_at')
      .eq('client_phone', phone)
      .order('created_at', { ascending: false })
      .then(async ({ data }) => {
        if (!data) { setLoading(false); return; }

        // Подгружаем счётчики ставок и вопросов
        const enriched = await Promise.all(
          data.map(async (o) => {
            const [{ count: bidCount }, { count: qCount }] = await Promise.all([
              supabaseBrowser.from('tender_bids').select('id', { count: 'exact', head: true }).eq('order_id', o.id).gt('amount', 0).neq('status', 'withdrawn'),
              supabaseBrowser.from('order_questions').select('id', { count: 'exact', head: true }).eq('order_id', o.id).eq('status', 'pending'),
            ]);
            return { ...o, _bid_count: bidCount ?? 0, _question_count: qCount ?? 0 };
          })
        );

        setOrders(enriched);
        setLoading(false);
      });
  }, [phone]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">Загружаем заказы...</p>
      </div>
    );
  }

  if (!phone) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-8 text-center max-w-sm">
          <div className="text-4xl mb-3">🔒</div>
          <p className="font-semibold text-gray-800 mb-1">Вы не авторизованы</p>
          <p className="text-gray-400 text-sm mb-4">Войдите через WhatsApp чтобы видеть свои заказы</p>
          <a href="/feed" className="block bg-green-500 text-white rounded-xl py-3 font-semibold text-sm">
            Перейти на главную →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <div className="bg-white border-b px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href="/feed" className="text-gray-400 hover:text-gray-600">←</a>
          <h1 className="font-bold text-gray-900">Мои заказы</h1>
        </div>
        <a href="/feed" className="text-sm text-green-600 font-medium">+ Новый</a>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-3">
        {orders.length === 0 && (
          <div className="text-center py-16">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-gray-500 font-medium">У вас пока нет заказов</p>
            <a href="/feed" className="mt-4 inline-block bg-green-500 text-white px-6 py-2.5 rounded-xl font-semibold text-sm">
              Создать заказ
            </a>
          </div>
        )}

        {orders.map((order) => {
          const s = STATUS_LABELS[order.status] ?? { label: order.status, color: 'text-gray-500 bg-gray-100' };
          return (
            <a
              key={order.id}
              href={`/feed/${order.token}`}
              className="block bg-white rounded-2xl shadow p-4 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between mb-2">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${s.color}`}>
                  {s.label}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(order.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
                </span>
              </div>

              <p className="text-gray-800 text-sm leading-relaxed line-clamp-2">
                {order.cargo_description ?? 'Нет описания'}
              </p>

              <div className="flex gap-4 mt-3">
                {(order._bid_count ?? 0) > 0 && (
                  <span className="text-xs text-green-600 font-medium">
                    💰 {order._bid_count} предложений
                  </span>
                )}
                {(order._question_count ?? 0) > 0 && (
                  <span className="text-xs text-orange-500 font-medium">
                    ❓ {order._question_count} вопросов
                  </span>
                )}
                {(order._bid_count ?? 0) === 0 && (order._question_count ?? 0) === 0 && (
                  <span className="text-xs text-gray-400">Ожидаем исполнителей...</span>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
