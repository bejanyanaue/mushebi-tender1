'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus = 'new' | 'bidding' | 'selected' | 'renegotiation' | 'completed' | 'canceled' | 'sos';

interface WinningBid {
  amount: number;
  tender_drivers: { name: string } | null;
}

interface Order {
  id: string;
  token: string;
  status: OrderStatus;
  address_from: string;
  address_to: string;
  client_name: string;
  client_phone: string;
  cargo_description: string | null;
  workers_needed: number;
  vehicles_needed: number;
  scheduled_at: string | null;
  renegotiation_amount: number | null;
  created_at: string;
  winning_bid: WinningBid | null;
}

interface CreateFormData {
  address_from: string;
  address_to: string;
  cargo_description: string;
  workers_needed: string;
  vehicles_needed: string;
  scheduled_at: string;
  client_name: string;
  client_phone: string;
  notes: string;
}

const EMPTY_FORM: CreateFormData = {
  address_from: '',
  address_to: '',
  cargo_description: '',
  workers_needed: '0',
  vehicles_needed: '1',
  scheduled_at: '',
  client_name: '',
  client_phone: '',
  notes: '',
};

// ─── Kanban columns config ────────────────────────────────────────────────────

const COLUMNS: { statuses: OrderStatus[]; label: string; color: string }[] = [
  { statuses: ['new', 'bidding'],          label: '⚡ Активные торги',      color: 'border-orange-400' },
  { statuses: ['selected'],                label: '✅ Выбран исполнитель',   color: 'border-green-400' },
  { statuses: ['renegotiation'],           label: '⚠️ Торг на месте',       color: 'border-yellow-400' },
  { statuses: ['sos'],                     label: '🆘 КРИТИЧЕСКИЙ СБОЙ',    color: 'border-red-500' },
  { statuses: ['completed', 'canceled'],   label: '📦 Архив',               color: 'border-gray-300' },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface PendingDriver {
  id: string;
  name: string;
  phone: string;
  specialization: string;
  created_at: string;
}

export default function AdminClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [form, setForm] = useState<CreateFormData>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [lastLink, setLastLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [restartingId, setRestartingId] = useState<string | null>(null);
  const [pendingDrivers, setPendingDrivers] = useState<PendingDriver[]>([]);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const linkRef = useRef<HTMLInputElement>(null);

  // ── Первичная загрузка заказов ──────────────────────────────────────────────
  const fetchOrders = useCallback(async () => {
    const { data, error } = await supabaseBrowser
      .from('tender_orders')
      .select(`
        id, token, status, address_from, address_to,
        client_name, client_phone, cargo_description,
        workers_needed, vehicles_needed, scheduled_at,
        renegotiation_amount, created_at,
        winning_bid:winning_bid_id (
          amount,
          tender_drivers ( name )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(200);

    if (!error && data) setOrders(data as unknown as Order[]);
    setLoadingOrders(false);
  }, []);

  const fetchPendingDrivers = useCallback(async () => {
    const { data } = await supabaseBrowser
      .from('tender_drivers')
      .select('id, name, phone, specialization, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    setPendingDrivers((data as PendingDriver[]) ?? []);
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchPendingDrivers();
  }, [fetchOrders, fetchPendingDrivers]);

  const handleActivateDriver = async (driverId: string) => {
    setActivatingId(driverId);
    const { error } = await supabaseBrowser
      .from('tender_drivers')
      .update({ status: 'active' })
      .eq('id', driverId);
    if (!error) setPendingDrivers((prev) => prev.filter((d) => d.id !== driverId));
    setActivatingId(null);
  };

  // ── Realtime подписка на tender_orders ────────────────────────────────────
  useEffect(() => {
    const channel = supabaseBrowser
      .channel('admin-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tender_orders' },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            // Для нового заказа делаем полный fetch с джойном
            const { data } = await supabaseBrowser
              .from('tender_orders')
              .select(`
                id, token, status, address_from, address_to,
                client_name, client_phone, cargo_description,
                workers_needed, vehicles_needed, scheduled_at,
                renegotiation_amount, created_at,
                winning_bid:winning_bid_id (
                  amount,
                  tender_drivers ( name )
                )
              `)
              .eq('id', (payload.new as { id: string }).id)
              .single();
            if (data) {
              setOrders((prev) => [data as unknown as Order, ...prev]);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as Partial<Order> & { id: string };
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabaseBrowser.removeChannel(channel);
    };
  }, []);

  // ── Создание заказа ────────────────────────────────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLastLink(null);
    try {
      const res = await fetch('/api/tender/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          workers_needed: Number(form.workers_needed),
          vehicles_needed: Number(form.vehicles_needed),
          scheduled_at: form.scheduled_at || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error ?? 'Ошибка создания заказа');
        return;
      }
      setLastLink(json.client_url);
      setForm(EMPTY_FORM);
    } catch {
      alert('Ошибка сети');
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = () => {
    if (!lastLink) return;
    navigator.clipboard.writeText(lastLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── Перезапуск аукциона (SOS → bidding) ───────────────────────────────────
  const handleRestart = async (orderId: string) => {
    setRestartingId(orderId);
    try {
      const res = await fetch('/api/tender/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId }),
      });
      if (!res.ok) {
        const json = await res.json();
        alert(json.error ?? 'Ошибка перезапуска');
      }
    } catch {
      alert('Ошибка сети');
    } finally {
      setRestartingId(null);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-100">

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3 shadow-sm">
        <span className="text-2xl">🚛</span>
        <h1 className="text-xl font-bold text-gray-900">mushebi.ge / Тендер — Панель менеджера</h1>
      </div>

      <div className="flex h-[calc(100vh-65px)]">

        {/* ── Левая панель: форма создания ──────────────────────────────────── */}
        <aside className="w-80 flex-shrink-0 bg-white border-r border-gray-200 overflow-y-auto p-5 flex flex-col gap-4">
          <h2 className="font-bold text-gray-800 text-base">🚀 Новый тендер</h2>

          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <Field label="Откуда *" required>
              <input
                type="text"
                placeholder="ул. Руставели 5, Тбилиси"
                value={form.address_from}
                onChange={(e) => setForm({ ...form, address_from: e.target.value })}
                required
                className={inputCls}
              />
            </Field>
            <Field label="Куда *" required>
              <input
                type="text"
                placeholder="пр. Агмашенебели 100"
                value={form.address_to}
                onChange={(e) => setForm({ ...form, address_to: e.target.value })}
                required
                className={inputCls}
              />
            </Field>
            <Field label="Описание груза">
              <input
                type="text"
                placeholder="Мебель, коробки, техника"
                value={form.cargo_description}
                onChange={(e) => setForm({ ...form, cargo_description: e.target.value })}
                className={inputCls}
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Грузчиков">
                <input
                  type="number" min={0} max={20}
                  value={form.workers_needed}
                  onChange={(e) => setForm({ ...form, workers_needed: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Машин">
                <input
                  type="number" min={1} max={10}
                  value={form.vehicles_needed}
                  onChange={(e) => setForm({ ...form, vehicles_needed: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Дата и время подачи">
              <input
                type="datetime-local"
                value={form.scheduled_at}
                onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Имя клиента *">
              <input
                type="text"
                placeholder="Гиорги"
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                required
                className={inputCls}
              />
            </Field>
            <Field label="Телефон клиента *">
              <input
                type="tel"
                placeholder="+995 5XX XXX XXX"
                value={form.client_phone}
                onChange={(e) => setForm({ ...form, client_phone: e.target.value })}
                required
                className={inputCls}
              />
            </Field>
            <Field label="Примечания">
              <textarea
                rows={2}
                placeholder="Лифт есть, 3-й этаж..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className={inputCls + ' resize-none'}
              />
            </Field>

            <button
              type="submit"
              disabled={submitting}
              className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-bold py-3 rounded-xl transition-colors text-sm"
            >
              {submitting ? 'Запускаем…' : '🚀 Запустить тендер'}
            </button>
          </form>

          {/* Ссылка для клиента после создания */}
          {lastLink && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex flex-col gap-2">
              <p className="text-green-700 font-semibold text-sm">✅ Тендер запущен!</p>
              <p className="text-xs text-gray-500 break-all">{lastLink}</p>
              <input ref={linkRef} type="hidden" value={lastLink} readOnly />
              <button
                onClick={copyLink}
                className="bg-green-500 hover:bg-green-600 text-white text-xs font-semibold py-2 px-3 rounded-lg transition-colors"
              >
                {copied ? '✅ Скопировано!' : '📋 Скопировать для клиента'}
              </button>
            </div>
          )}
          {/* ── Ожидающие активации мастера ───────────────────────────────── */}
          <div className="mt-2">
            <h2 className="font-bold text-gray-800 text-base mb-3">
              👷 Ожидают активации
              {pendingDrivers.length > 0 && (
                <span className="ml-2 bg-red-100 text-red-600 text-xs font-bold px-2 py-0.5 rounded-full">
                  {pendingDrivers.length}
                </span>
              )}
            </h2>

            {pendingDrivers.length === 0 ? (
              <p className="text-gray-400 text-xs">Нет заявок</p>
            ) : (
              <div className="flex flex-col gap-2">
                {pendingDrivers.map((driver) => (
                  <div key={driver.id} className="border border-gray-200 rounded-xl p-3 flex flex-col gap-2">
                    <div>
                      <p className="font-semibold text-sm text-gray-900">{driver.name}</p>
                      <p className="text-xs text-gray-500">{driver.phone}</p>
                      <p className="text-xs text-gray-400">{driver.specialization}</p>
                    </div>
                    <button
                      onClick={() => handleActivateDriver(driver.id)}
                      disabled={activatingId === driver.id}
                      className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white text-xs font-bold py-1.5 rounded-lg transition-colors"
                    >
                      {activatingId === driver.id ? '…' : '✅ Активировать'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* ── Канбан-доска ──────────────────────────────────────────────────── */}
        <main className="flex-1 overflow-x-auto p-5">
          {loadingOrders ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <span className="text-4xl animate-spin">⚙️</span>
            </div>
          ) : (
            <div className="flex gap-4 h-full" style={{ minWidth: `${COLUMNS.length * 280}px` }}>
              {COLUMNS.map((col) => {
                const colOrders = orders.filter((o) => col.statuses.includes(o.status));
                return (
                  <div key={col.label} className="flex flex-col flex-shrink-0 w-64">
                    {/* Заголовок колонки */}
                    <div className={`rounded-xl border-t-4 ${col.color} bg-white shadow-sm px-4 py-3 mb-3 flex items-center justify-between`}>
                      <span className="font-semibold text-gray-800 text-sm">{col.label}</span>
                      <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-0.5 rounded-full">
                        {colOrders.length}
                      </span>
                    </div>

                    {/* Карточки */}
                    <div className="flex flex-col gap-3 overflow-y-auto flex-1 pb-2">
                      {colOrders.map((order) => (
                        <OrderCard
                          key={order.id}
                          order={order}
                          onRestart={handleRestart}
                          restarting={restartingId === order.id}
                        />
                      ))}
                      {colOrders.length === 0 && (
                        <p className="text-center text-gray-400 text-xs mt-4">Пусто</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ─── OrderCard ────────────────────────────────────────────────────────────────

function OrderCard({
  order,
  onRestart,
  restarting,
}: {
  order: Order;
  onRestart: (id: string) => void;
  restarting: boolean;
}) {
  const isSos = order.status === 'sos';
  const shortId = order.id.slice(0, 8).toUpperCase();

  return (
    <div
      className={[
        'bg-white rounded-xl shadow-sm border p-4 flex flex-col gap-2 transition-all',
        isSos
          ? 'border-red-400 animate-pulse-red ring-2 ring-red-300'
          : 'border-gray-100 hover:shadow-md',
      ].join(' ')}
      style={isSos ? { animation: 'sosPulse 1.5s ease-in-out infinite' } : undefined}
    >
      {/* SOS баннер */}
      {isSos && (
        <div className="bg-red-500 text-white text-xs font-bold text-center py-1 rounded-lg">
          ⚠️ ВНИМАНИЕ! Клиент отклонил цену!
        </div>
      )}

      {/* Заголовок */}
      <div className="flex items-start justify-between gap-1">
        <span className="font-mono text-xs text-gray-400">#{shortId}</span>
        <StatusBadge status={order.status} />
      </div>

      {/* Адреса */}
      <div className="text-xs text-gray-700 flex flex-col gap-0.5">
        <span className="flex gap-1"><span>📍</span><span className="truncate">{order.address_from}</span></span>
        <span className="flex gap-1"><span>🏁</span><span className="truncate">{order.address_to}</span></span>
      </div>

      {/* Клиент */}
      <div className="text-xs text-gray-600 flex flex-col gap-0.5 border-t border-gray-50 pt-2">
        <span>👤 {order.client_name}</span>
        <span>📱 {order.client_phone}</span>
      </div>

      {/* Груз */}
      {order.cargo_description && (
        <p className="text-xs text-gray-500 truncate">📦 {order.cargo_description}</p>
      )}

      {/* Цена победителя */}
      {order.status === 'selected' && order.winning_bid && (
        <div className="bg-green-50 rounded-lg px-3 py-1.5 text-sm font-semibold text-green-700">
          💰 {order.winning_bid.amount} ₾
          {order.winning_bid.tender_drivers?.name && (
            <span className="font-normal text-green-600"> · {order.winning_bid.tender_drivers.name}</span>
          )}
        </div>
      )}

      {/* Форс-мажор цена */}
      {order.status === 'renegotiation' && order.renegotiation_amount && (
        <div className="bg-yellow-50 rounded-lg px-3 py-1.5 text-sm text-yellow-700">
          ↗️ Запрошено: <strong>{order.renegotiation_amount} ₾</strong>
        </div>
      )}

      {/* Время подачи */}
      {order.scheduled_at && (
        <p className="text-xs text-gray-400">
          🕐 {new Date(order.scheduled_at).toLocaleString('ru-RU', {
            timeZone: 'Asia/Tbilisi',
            day: 'numeric', month: 'short',
            hour: '2-digit', minute: '2-digit',
          })}
        </p>
      )}

      {/* Ссылка для клиента */}
      <a
        href={`/tender/order/${order.token}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-blue-500 hover:underline truncate"
      >
        🔗 Ссылка клиента
      </a>

      {/* SOS: кнопка перезапуска */}
      {isSos && (
        <button
          onClick={() => onRestart(order.id)}
          disabled={restarting}
          className="mt-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors w-full"
        >
          {restarting ? 'Перезапускаем…' : '♻️ Перезапустить аукцион'}
        </button>
      )}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_MAP: Record<OrderStatus, { label: string; className: string }> = {
  new:           { label: 'Новый',           className: 'bg-gray-100 text-gray-600' },
  bidding:       { label: '⚡ Аукцион',      className: 'bg-orange-100 text-orange-700' },
  selected:      { label: '✅ Выбран',        className: 'bg-green-100 text-green-700' },
  renegotiation: { label: '⚠️ Торг',         className: 'bg-yellow-100 text-yellow-700' },
  completed:     { label: '🎉 Выполнен',      className: 'bg-blue-100 text-blue-700' },
  canceled:      { label: 'Отменён',          className: 'bg-gray-100 text-gray-500' },
  sos:           { label: '🆘 SOS',           className: 'bg-red-100 text-red-700' },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, className } = STATUS_MAP[status] ?? STATUS_MAP.new;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${className}`}>
      {label}
    </span>
  );
}

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-600">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  'border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 w-full focus:outline-none focus:ring-2 focus:ring-orange-300 transition-shadow';
