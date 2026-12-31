import { Lang, CartItem, Vegetable, amountFor, weightLabel, unitPriceLabel, FREE_DELIVERY_MIN, DELIVERY_CHARGE } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Trash2, ShoppingCart, X } from 'lucide-react';

interface Props {
  lang: Lang;
  cart: CartItem[];
  open: boolean;
  onClose: () => void;
  onRemove: (index: number) => void;
  onCheckout: () => void;
}

export default function CartDrawer({ lang, cart, open, onClose, onRemove, onCheckout }: Props) {
  const subtotal = cart.reduce((s, i) => s + i.amount, 0);
  const freeDelivery = subtotal >= FREE_DELIVERY_MIN;
  const total = subtotal + (freeDelivery ? 0 : DELIVERY_CHARGE);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative ml-auto h-full w-full max-w-md bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="text-lg font-bold text-gray-900">
            {t('yourCart', lang)} ({cart.length})
          </h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.length === 0 && (
            <p className="py-10 text-center text-gray-500">{t('cartEmpty', lang)}</p>
          )}
          {cart.map((item, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-2.5">
              <img src={item.vegetable.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-gray-900 truncate">
                  {lang === 'gu' ? item.vegetable.gu_name : item.vegetable.hi_name}
                </div>
                <div className="text-xs text-gray-500">
                  {weightLabel(item.grams)} · {unitPriceLabel(item.vegetable)}
                </div>
              </div>
              <div className="text-sm font-bold text-gray-900">₹{item.amount}</div>
              <button onClick={() => onRemove(i)} className="rounded-full p-1.5 text-red-500 hover:bg-red-50">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        {cart.length > 0 && (
          <div className="border-t p-4">
            {freeDelivery ? (
              <div className="mb-2 rounded-xl bg-green-50 border border-green-200 px-3 py-1.5 text-center text-sm font-bold text-green-700">
                {t('freeDelivery', lang)}
              </div>
            ) : (
              <div className="mb-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-center text-xs font-semibold text-amber-800">
                {t('addMoreForFree', lang).replace('{n}', String(Math.ceil(FREE_DELIVERY_MIN - subtotal)))}
              </div>
            )}
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-600">{t('items', lang)}</span>
              <span className="text-sm font-bold text-gray-900">₹{subtotal}</span>
            </div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-600">
                {freeDelivery ? t('freeDelivery', lang) : t('deliveryCharge', lang)}
              </span>
              <span className={`text-sm font-bold ${freeDelivery ? 'text-green-700' : 'text-gray-900'}`}>
                {freeDelivery ? '₹0' : `₹${DELIVERY_CHARGE}`}
              </span>
            </div>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="text-sm font-semibold text-gray-600">{t('total', lang)}</span>
              <span className="text-xl font-extrabold text-green-700">₹{total}</span>
            </div>
            <button
              onClick={onCheckout}
              className="w-full rounded-xl bg-green-600 py-3 text-base font-bold text-white active:scale-[0.98]"
            >
              {t('checkout', lang)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
