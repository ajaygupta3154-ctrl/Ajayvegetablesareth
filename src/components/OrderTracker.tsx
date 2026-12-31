import { useState } from 'react';
import { Lang, ORDER_STATUS_FLOW, OrderStatus, SHOP } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Truck, Package, CheckCircle2, Circle, Loader2, Search, MapPin, Phone } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shop-api`;

interface Props {
  lang: Lang;
  open: boolean;
  onClose: () => void;
}

interface TrackedOrder {
  order_code: string;
  customer_name: string;
  village: string;
  delivery_slot: string | null;
  status: OrderStatus;
  total_amount: number;
  items: { name: string; weight: string; amount: number }[];
  created_at: string;
}

export default function OrderTracker({ lang, open, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<TrackedOrder[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  if (!open) return null;

  async function track() {
    if (!query.trim()) return;
    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'track-order', query: query.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error();
      const found: TrackedOrder[] = data.orders ?? [];
      setOrders(found);
      if (found.length === 0) setNotFound(true);
    } catch {
      setNotFound(true);
      setOrders(null);
    } finally {
      setLoading(false);
    }
  }

  function statusLabel(status: OrderStatus, village: string): string {
    switch (status) {
      case 'confirmed': return t('statusConfirmed', lang);
      case 'packing': return t('statusPacking', lang);
      case 'out_for_delivery': return t('statusOut', lang) + ' - ' + village;
      case 'delivered': return t('statusDelivered', lang);
      default: return status;
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-50">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <Truck size={18} /> {t('trackOrder', lang)}
        </h2>
        <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">
          <Circle size={0} className="hidden" />
          ✕
        </button>
      </div>

      <div className="mx-auto max-w-lg px-4 py-4 pb-10">
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && track()}
            placeholder={t('trackHint', lang)}
            className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
          />
          <button onClick={track} className="rounded-xl bg-green-600 px-4 text-white">
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          </button>
        </div>

        {notFound && (
          <p className="mt-6 text-center text-sm text-gray-500">{t('orderNotFound', lang)}</p>
        )}

        <div className="mt-4 space-y-4">
          {orders?.map((o) => {
            const stepIndex = ORDER_STATUS_FLOW.indexOf(o.status);
            return (
              <div key={o.order_code} className="rounded-2xl bg-white border border-gray-100 shadow-sm p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-gray-900">{o.customer_name}</div>
                    <div className="text-xs text-gray-500">
                      {t('yourOrderCode', lang)}: <span className="font-mono font-bold">{o.order_code}</span>
                    </div>
                  </div>
                  <div className="text-base font-extrabold text-green-700">₹{o.total_amount}</div>
                </div>

                <div className="space-y-0">
                  {ORDER_STATUS_FLOW.map((step, i) => {
                    const done = i <= stepIndex;
                    const isLast = i === ORDER_STATUS_FLOW.length - 1;
                    const icon = step === 'packing' ? <Package size={16} /> : <Truck size={16} />;
                    return (
                      <div key={step} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`flex h-7 w-7 items-center justify-center rounded-full ${done ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-400'} ${i === stepIndex ? 'animate-pulse' : ''}`}>
                            {done && i === stepIndex ? icon : done ? <CheckCircle2 size={16} /> : <Circle size={14} />}
                          </div>
                          {!isLast && <div className={`w-0.5 flex-1 ${i < stepIndex ? 'bg-green-600' : 'bg-gray-200'}`} style={{ minHeight: 20 }} />}
                        </div>
                        <div className={`pb-4 text-sm ${done ? 'font-bold text-gray-900' : 'text-gray-400'}`}>
                          {statusLabel(step, o.village)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {o.status === 'out_for_delivery' && (
                  <div className="mt-1 rounded-xl border border-green-200 bg-green-50 p-3">
                    <div className="text-xs font-bold text-green-800">{t('routeTo', lang).replace('{village}', o.village)}</div>
                    <div className="relative mt-2 h-2 rounded-full bg-green-200">
                      <div className="absolute inset-y-0 left-0 w-1/2 animate-pulse rounded-full bg-gradient-to-r from-green-500 to-emerald-400" />
                      <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 text-sm">🚚</span>
                      <span className="absolute -top-0.5 right-0 text-sm">🏠</span>
                    </div>
                    <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-green-700">
                      <span>🏪 અરેઠ સ્ટોર</span>
                      <span>{t('eta', lang)}</span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&origin=Areth&destination=${encodeURIComponent(o.village)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1 rounded-lg bg-white px-2 py-1.5 text-[11px] font-bold text-green-700 border border-green-300"
                      >
                        <MapPin size={12} /> {t('viewLiveRoute', lang)}
                      </a>
                      <a
                        href={`tel:${SHOP.phone}`}
                        className="flex items-center justify-center gap-1 rounded-lg bg-green-600 px-2 py-1.5 text-[11px] font-bold text-white"
                      >
                        <Phone size={12} /> {t('callDeliveryBoy', lang)}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
