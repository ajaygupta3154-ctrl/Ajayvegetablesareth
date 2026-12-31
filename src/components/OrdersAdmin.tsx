import { useEffect, useState } from 'react';
import { Lang, ORDER_STATUS_FLOW, OrderStatus } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Loader2, RefreshCw } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shop-api`;

interface Props {
  lang: Lang;
  pin: string;
}

interface OrderRow {
  order_code: string;
  customer_name: string;
  customer_mobile: string;
  village: string;
  delivery_slot: string | null;
  status: OrderStatus;
  total_amount: number;
  delivery_charge: number;
  items: { name: string; weight: string; amount: number }[];
  created_at: string;
}

export default function OrdersAdmin({ lang, pin }: Props) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'orders-list', mobile: '', pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setStatus(orderCode: string, status: OrderStatus) {
    setBusyCode(orderCode);
    try {
      await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update-order-status', order_code: orderCode, status, pin }),
      });
      setOrders((prev) => prev.map((o) => (o.order_code === orderCode ? { ...o, status } : o)));
    } finally {
      setBusyCode(null);
    }
  }

  function statusLabel(status: OrderStatus): string {
    switch (status) {
      case 'confirmed': return t('statusConfirmed', lang);
      case 'packing': return t('statusPacking', lang);
      case 'out_for_delivery': return t('statusOut', lang);
      case 'delivered': return t('statusDelivered', lang);
      default: return status;
    }
  }

  if (loading) return <Loader2 size={20} className="mx-auto my-4 animate-spin text-green-700" />;

  return (
    <div className="space-y-3">
      <button onClick={load} className="flex items-center gap-1.5 rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700">
        <RefreshCw size={13} /> {t('viewOrders', lang)}
      </button>

      {orders.length === 0 && <p className="text-sm text-gray-500">{t('noOrders', lang)}</p>}

      {orders.map((o) => (
        <div key={o.order_code} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-bold text-gray-900">{o.customer_name} · {o.customer_mobile}</div>
              <div className="text-xs text-gray-500">
                {o.village} · {o.delivery_slot === 'evening' ? t('eveningSlot', lang) : o.delivery_slot === 'morning' ? t('morningSlot', lang) : '-'} ·{' '}
                <span className="font-mono">{o.order_code}</span>
              </div>
              <div className="mt-1 text-xs text-gray-600">
                {o.items.map((it) => `${it.name} ${it.weight}`).join(', ')}
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-sm font-extrabold text-green-700">₹{o.total_amount}</div>
              {Number(o.delivery_charge) > 0 && (
                <div className="text-[10px] text-gray-500">+₹{o.delivery_charge} {t('deliveryCharge', lang)}</div>
              )}
            </div>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1">
            {ORDER_STATUS_FLOW.map((s) => (
              <button
                key={s}
                onClick={() => setStatus(o.order_code, s)}
                disabled={busyCode === o.order_code}
                className={`rounded-lg px-1 py-1.5 text-[10px] font-bold leading-tight ${
                  o.status === s ? 'bg-green-600 text-white' : 'bg-white text-gray-600 border border-gray-300'
                }`}
              >
                {statusLabel(s)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
