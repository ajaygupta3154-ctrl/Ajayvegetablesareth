import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Lang,
  Vegetable,
  CartItem,
  SHOP,
  VILLAGES,
  OWNER_MOBILE,
  FREE_DELIVERY_MIN,
  DELIVERY_CHARGE,
  CATEGORIES,
  VegCategory,
  DEFAULT_BANNER_SLIDES,
} from '@/lib/constants';
import { t } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import VoiceOrder from '@/components/VoiceOrder';
import VegetableCard from '@/components/VegetableCard';
import CartDrawer from '@/components/CartDrawer';
import CheckoutForm from '@/components/CheckoutForm';
import AdminPanel from '@/components/AdminPanel';
import CustomerUdhaar from '@/components/CustomerUdhaar';
import BulkOrderForm from '@/components/BulkOrderForm';
import OrderTracker from '@/components/OrderTracker';
import OrdersAdmin from '@/components/OrdersAdmin';
import OfferBanner from '@/components/OfferBanner';
import OwnerLogin from '@/components/OwnerLogin';
import {
  Phone,
  MessageCircle,
  ShoppingCart,
  Loader2,
  ShieldCheck,
  LogOut,
  User,
  X,
  Truck,
  PartyPopper,
  Lock,
  Sun,
  Sunset,
  Search,
} from 'lucide-react';

interface SavedCustomer {
  name: string;
  mobile: string;
  village: string;
  landmark: string;
}

export default function App() {
  const [lang, setLang] = useState<Lang>('gu');
  const [vegetables, setVegetables] = useState<Vegetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ownerLoginOpen, setOwnerLoginOpen] = useState(false);
  const [customerMobile, setCustomerMobile] = useState<string | null>(
    localStorage.getItem('customer_mobile'),
  );
  const [customerLoginOpen, setCustomerLoginOpen] = useState(false);
  const [loginMobileInput, setLoginMobileInput] = useState('');
  const [ownerMobileInput, setOwnerMobileInput] = useState('');
  const [ownerPinInput, setOwnerPinInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [orderTick, setOrderTick] = useState(0);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [ordersAdminOpen, setOrdersAdminOpen] = useState(false);
  const [ordersAdminPin, setOrdersAdminPin] = useState<string | null>(null);
  const [ordersAdminPinInput, setOrdersAdminPinInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<VegCategory | 'all'>('all');
  const [bannerSlides, setBannerSlides] = useState(DEFAULT_BANNER_SLIDES as { gu: string; hi: string }[]);
  const [deliveryVillages, setDeliveryVillages] = useState<string[]>(VILLAGES.map((v) => v.en));
  const [adminPin, setAdminPin] = useState<string | null>(localStorage.getItem('ajay_admin_pin'));

  const savedCustomer: SavedCustomer | null = (() => {
    try {
      const raw = localStorage.getItem('customer_details');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const loadVegetables = useCallback(async () => {
    const { data, error } = await supabase
      .from('vegetables')
      .select('*')
      .order('sort_order');
    if (!error && data) setVegetables(data as Vegetable[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadVegetables();
  }, [loadVegetables]);

  useEffect(() => {
    const channel = supabase
      .channel('vegetables-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'vegetables' },
        () => loadVegetables(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadVegetables]);

  function addToCart(item: CartItem) {
    setCart((prev) => [...prev, item]);
  }

  const cartCount = cart.length;
  const subtotal = cart.reduce((s, i) => s + i.amount, 0);
  const cartTotal = subtotal + (subtotal >= FREE_DELIVERY_MIN || subtotal === 0 ? 0 : DELIVERY_CHARGE);

  function ownerLogin() {
    if (ownerMobileInput.replace(/\D/g, '') === OWNER_MOBILE && ownerPinInput === '7890') {
      setIsAdmin(true);
      setOwnerLoginOpen(false);
      setOwnerMobileInput('');
      setOwnerPinInput('');
      setLoginError(null);
      localStorage.setItem('ajay_owner', '1');
    } else {
      setLoginError(t('wrongCredentials', lang));
    }
  }

  function ownerLogout() {
    setIsAdmin(false);
    localStorage.removeItem('ajay_owner');
  }

  useEffect(() => {
    if (localStorage.getItem('ajay_owner') === '1') setIsAdmin(true);
  }, []);

  useEffect(() => {
    const API = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shop-api`;
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'get-banner' }),
    })
      .then((r) => r.json())
      .then((d) => {
        try {
          const slides = d.slides ? JSON.parse(d.slides) : null;
          if (Array.isArray(slides) && slides.length) setBannerSlides(slides);
        } catch {
          /* keep defaults */
        }
      })
      .catch(() => {});
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'get-villages' }),
    })
      .then((r) => r.json())
      .then((d) => {
        try {
          const list = d.villages ? JSON.parse(d.villages) : null;
          if (Array.isArray(list) && list.length) setDeliveryVillages(list);
        } catch {
          /* keep defaults */
        }
      })
      .catch(() => {});
  }, []);

  const filteredVegetables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vegetables.filter((v) => {
      if (category !== 'all' && (v.category ?? 'daily') !== category) return false;
      if (!q) return true;
      return (
        v.gu_name.toLowerCase().includes(q) ||
        v.hi_name.toLowerCase().includes(q) ||
        v.en_name.toLowerCase().includes(q)
      );
    });
  }, [vegetables, searchQuery, category]);

  function customerLogin() {
    const mob = loginMobileInput.replace(/\D/g, '');
    if (mob.length !== 10) {
      setLoginError(t('mobileRequired', lang));
      return;
    }
    setCustomerMobile(mob);
    localStorage.setItem('customer_mobile', mob);
    setCustomerLoginOpen(false);
    setLoginMobileInput('');
    setLoginError(null);
  }

  function customerLogout() {
    setCustomerMobile(null);
    localStorage.removeItem('customer_mobile');
  }

  const today = new Date().toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'hi-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-green-700 text-white shadow">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-2.5">
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold leading-tight">{SHOP.nameEn}</h1>
            <p className="truncate text-xs opacity-90">{SHOP.nameGu}</p>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {(['gu', 'hi'] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                  lang === l ? 'bg-white text-green-700' : 'bg-green-600 text-white'
                }`}
              >
                {l === 'gu' ? 'ગુજરાતી' : 'हिंदी'}
              </button>
            ))}
            <button
              onClick={() => setTrackOpen(true)}
              className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1.5 text-xs font-bold"
            >
              <Truck size={14} /> {t('trackOrder', lang)}
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative rounded-full bg-white/20 p-2"
              aria-label="cart"
            >
              <ShoppingCart size={18} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Banner */}
      <section className="bg-green-700 text-white pb-6">
        <div className="mx-auto max-w-lg px-4">
          <OfferBanner lang={lang} slides={bannerSlides} />
          <div className="mt-2 rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs font-semibold opacity-90">{t('today', lang)}: {today}</p>
            <p className="mt-2 text-sm font-bold">{t('deliveryAreas', lang)}:</p>
            <p className="text-xs leading-relaxed opacity-90">
              {VILLAGES.map((v) => (lang === 'gu' ? v.gu : v.hi)).join(' · ')}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={`tel:${SHOP.phone}`}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 text-sm font-bold text-green-700 active:scale-[0.98]"
              >
                <Phone size={16} /> {t('call', lang)}
              </a>
              <a
                href={`https://wa.me/${SHOP.phone}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-green-500 py-2.5 text-sm font-bold text-white active:scale-[0.98]"
              >
                <MessageCircle size={16} /> {t('whatsapp', lang)}
              </a>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2">
                <Sun size={14} className="flex-shrink-0" />
                <span>{t('morningDelivery', lang)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2">
                <Sunset size={14} className="flex-shrink-0" />
                <span>{t('eveningDelivery', lang)}</span>
              </div>
            </div>
            <p className="mt-2 text-center text-xs opacity-80">{SHOP.phoneLocal}</p>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-lg">
        <div className="px-4 pt-3">
          <button
            onClick={() => setBulkOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-amber-500 bg-amber-50 py-3 text-sm font-extrabold text-amber-800 active:scale-[0.98]"
          >
            <PartyPopper size={18} /> {t('shaadiOrder', lang)}
          </button>
        </div>

        <VoiceOrder lang={lang} vegetables={vegetables} onAdd={addToCart} />

        {customerMobile && (
          <div className="px-4 pb-2">
            <CustomerUdhaar lang={lang} mobile={customerMobile} />
            <button
              onClick={customerLogout}
              className="mt-1 flex w-full items-center justify-center gap-1 rounded-xl bg-gray-100 py-2 text-xs font-semibold text-gray-600"
            >
              <LogOut size={14} /> {t('logout', lang)}
            </button>
          </div>
        )}

        <h2 className="px-4 pb-2 pt-2 text-base font-bold text-gray-900">{t('ourVegetables', lang)}</h2>

        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2.5">
            <Search size={17} className="flex-shrink-0 text-gray-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder', lang)}
              className="w-full text-base focus:outline-none"
            />
          </div>
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                  category === c.key ? 'bg-green-600 text-white' : 'bg-white text-gray-700 border border-gray-300'
                }`}
              >
                {lang === 'gu' ? c.gu : c.hi}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Loader2 size={28} className="mx-auto my-10 animate-spin text-green-700" />
        ) : filteredVegetables.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">{t('orderNotFound', lang)}</p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 px-4">
            {filteredVegetables.map((veg) => (
              <VegetableCard key={veg.id} veg={veg} lang={lang} onAdd={addToCart} />
            ))}
          </div>
        )}

        {/* Owner access (hidden from customers as a subtle footer link) */}
        {isAdmin && adminPin ? (
          <div className="px-4 pt-6">
            <div className="flex items-center justify-between rounded-xl bg-green-50 border border-green-200 px-3 py-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-green-800">
                <ShieldCheck size={16} /> {t('adminMode', lang)}
              </span>
              <button
                onClick={() => {
                  setIsAdmin(false);
                  setAdminPin(null);
                  localStorage.removeItem('ajay_owner');
                  localStorage.removeItem('ajay_admin_pin');
                }}
                className="flex items-center gap-1 text-xs font-semibold text-red-600"
              >
                <LogOut size={14} /> {t('logout', lang)}
              </button>
            </div>
            <AdminPanel
              lang={lang}
              pin={adminPin}
              vegetables={vegetables}
              onRefresh={loadVegetables}
              bannerSlides={bannerSlides}
              onBannerChange={setBannerSlides}
              villages={deliveryVillages}
              onVillagesChange={setDeliveryVillages}
            />
          </div>
        ) : (
          <div className="px-4 pt-8 text-center">
            <button
              onClick={() => setOwnerLoginOpen(true)}
              className="text-[11px] text-gray-400 underline"
            >
              {t('ownerLogin', lang)}
            </button>
          </div>
        )}

        {/* Order status admin (PIN protected, lock icon) */}
        <div className="px-4 pt-4 text-center">
          {ordersAdminPin ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
                  <Truck size={16} /> {t('ordersAdmin', lang)}
                </span>
                <button onClick={() => setOrdersAdminPin(null)} className="text-xs font-semibold text-red-600">
                  {t('logout', lang)}
                </button>
              </div>
              <OrdersAdmin lang={lang} pin={ordersAdminPin} />
            </div>
          ) : (
            <button
              onClick={() => setOrdersAdminOpen(true)}
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-400"
              aria-label="orders admin"
            >
              <Lock size={14} />
            </button>
          )}
        </div>

        {/* Footer */}
        <footer className="mt-8 bg-green-800 px-4 py-6 text-white">
          <div className="mx-auto max-w-lg text-center">
            <p className="text-base font-extrabold">{SHOP.nameEn}</p>
            <p className="text-xs opacity-90">{SHOP.nameGu}</p>
            <p className="mt-2 text-xs opacity-90">
              {t('contact', lang)}: {SHOP.phoneLocal} (Call / WhatsApp)
            </p>
            <p className="mt-1 text-xs opacity-75">
              {t('deliveryAreas', lang)}: {VILLAGES.map((v) => (lang === 'gu' ? v.gu : v.hi)).join(', ')}
            </p>
            <p className="mt-3 text-[10px] opacity-60">
              © {new Date().getFullYear()} {SHOP.nameEn}. {t('allRights', lang)}
            </p>
          </div>
        </footer>
      </main>

      {/* Sticky bottom cart bar */}
      {cartCount > 0 && !checkoutOpen && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="flex-1">
              <div className="text-xs text-gray-500">
                {cartCount} {t('items', lang)}
                {subtotal < FREE_DELIVERY_MIN && (
                  <span className="text-amber-700"> · +₹{DELIVERY_CHARGE} {t('deliveryCharge', lang)}</span>
                )}
                {subtotal >= FREE_DELIVERY_MIN && (
                  <span className="text-green-700"> · {t('freeDelivery', lang)}</span>
                )}
              </div>
              <div className="text-lg font-extrabold text-gray-900">₹{cartTotal}</div>
            </div>
            <button
              onClick={() => setCheckoutOpen(true)}
              className="flex-1 rounded-xl bg-green-600 py-3 text-sm font-bold text-white active:scale-[0.98]"
            >
              {t('checkout', lang)}
            </button>
          </div>
        </div>
      )}

      {/* Cart drawer */}
      <CartDrawer
        lang={lang}
        cart={cart}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onRemove={(i) => setCart((prev) => prev.filter((_, idx) => idx !== i))}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {/* Checkout modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-50">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3">
            <h2 className="text-base font-bold text-gray-900">{t('sendWhatsApp', lang)}</h2>
            <button onClick={() => setCheckoutOpen(false)} className="rounded-full p-2 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>
          <div className="mx-auto max-w-lg pb-10">
            <CheckoutForm
              lang={lang}
              cart={cart}
              savedCustomer={savedCustomer}
              onDone={() => {
                setCart([]);
                setCheckoutOpen(false);
                setOrderTick((n) => n + 1);
              }}
            />
          </div>
        </div>
      )}

      {/* Owner login modal */}
      <OwnerLogin
        lang={lang}
        open={ownerLoginOpen}
        onClose={() => setOwnerLoginOpen(false)}
        onSuccess={() => {
          setIsAdmin(true);
          setAdminPin(localStorage.getItem('ajay_admin_pin'));
          setOwnerLoginOpen(false);
        }}
      />

      {/* Bulk order form */}
      <BulkOrderForm lang={lang} open={bulkOpen} onClose={() => setBulkOpen(false)} />

      {/* Order tracker */}
      <OrderTracker lang={lang} open={trackOpen} onClose={() => setTrackOpen(false)} />

      {/* Orders admin PIN modal */}
      {ordersAdminOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOrdersAdminOpen(false)} />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
              <Lock size={18} /> {t('ordersAdmin', lang)}
            </h3>
            <input
              value={ordersAdminPinInput}
 onChange={(e) => setOrdersAdminPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={t('enterPin', lang)}
              inputMode="numeric"
              type="password"
              className="mb-3 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base"
            />
            {loginError && <p className="mb-2 text-sm text-red-600">{loginError}</p>}
            <button
              onClick={() => {
                if (ordersAdminPinInput === '1234') {
                  setOrdersAdminPin('1234');
                  setOrdersAdminOpen(false);
                  setOrdersAdminPinInput('');
                  setLoginError(null);
                } else {
                  setLoginError(t('wrongCredentials', lang));
                }
              }}
              className="w-full rounded-xl bg-green-600 py-2.5 text-sm font-bold text-white"
            >
              {t('login', lang)}
            </button>
          </div>
        </div>
      )}

      {/* Customer login modal */}
      {customerLoginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCustomerLoginOpen(false)} />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
              <User size={18} /> {t('customerLogin', lang)}
            </h3>
            <input
              value={loginMobileInput}
              onChange={(e) => setLoginMobileInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={t('enterMobile', lang)}
              inputMode="numeric"
              className="mb-3 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base"
            />
            {loginError && <p className="mb-2 text-sm text-red-600">{loginError}</p>}
            <button
              onClick={customerLogin}
              className="w-full rounded-xl bg-green-600 py-2.5 text-sm font-bold text-white"
            >
              {t('login', lang)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
