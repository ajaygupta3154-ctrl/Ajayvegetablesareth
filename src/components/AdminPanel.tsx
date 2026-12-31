import { useEffect, useState } from 'react';
import { Lang, Vegetable, Unit, UNIT_LABEL, VegCategory, DEFAULT_VILLAGES } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Plus, Trash2, Save, Loader2, Megaphone, MapPin, Settings } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shop-api`;

interface Props {
  lang: Lang;
  pin: string;
  vegetables: Vegetable[];
  onRefresh: () => void;
  bannerSlides: { gu: string; hi: string }[];
  onBannerChange: (slides: { gu: string; hi: string }[]) => void;
  villages: string[];
  onVillagesChange: (villages: string[]) => void;
}

interface UdhaarEntry {
  id: string;
  customer_mobile: string;
  kind: 'debit' | 'credit';
  amount: number;
  note: string | null;
  created_by: string;
  created_at: string;
}

type Tab = 'prices' | 'orders' | 'banner' | 'villages' | 'udhaar' | 'add' | 'settings';

export default function AdminPanel({
  lang,
  pin,
  vegetables,
  onRefresh,
  bannerSlides,
  onBannerChange,
  villages,
  onVillagesChange,
}: Props) {
  const [tab, setTab] = useState<Tab>('prices');
  const [entries, setEntries] = useState<UdhaarEntry[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [newVeg, setNewVeg] = useState({ gu_name: '', hi_name: '', en_name: '', price: '', unit: 'kg', image_url: '', category: 'daily' });
  const [entryMobile, setEntryMobile] = useState('');
  const [entryName, setEntryName] = useState('');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryKind, setEntryKind] = useState<'debit' | 'credit'>('debit');
  const [entryNote, setEntryNote] = useState('');

  const [newVillage, setNewVillage] = useState('');

  useEffect(() => {
    if (tab === 'udhaar') loadUdhaar();
  }, [tab]);

  async function callApi(payload: Record<string, unknown>) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, ...payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  async function loadUdhaar() {
    try {
      const data = await callApi({ action: 'udhaar-list' });
      setEntries(data.entries ?? []);
    } catch {
      setMsg('Could not load Udhaar Khata');
    }
  }

  async function updateVeg(id: string, patch: Record<string, unknown>) {
    setSavingId(id);
    setMsg(null);
    try {
      await callApi({ action: 'update-vegetable', id, ...patch });
      setMsg(t('priceUpdated', lang));
      onRefresh();
    } catch {
      setMsg('Save failed');
    } finally {
      setSavingId(null);
    }
  }

  async function addVeg() {
    if (!newVeg.gu_name || !newVeg.hi_name || !newVeg.en_name || !newVeg.price) {
      setMsg('Fill all name and price fields');
      return;
    }
    setMsg(null);
    try {
      await callApi({ action: 'add-vegetable', ...newVeg, price: Number(newVeg.price) });
      setMsg(t('vegAdded', lang));
      setNewVeg({ gu_name: '', hi_name: '', en_name: '', price: '', unit: 'kg', image_url: '', category: 'daily' });
      onRefresh();
    } catch {
      setMsg('Add failed');
    }
  }

  async function removeVeg(id: string) {
    try {
      await callApi({ action: 'delete-vegetable', id });
      onRefresh();
    } catch {
      setMsg('Delete failed');
    }
  }

  async function addUdhaarEntry() {
    const amount = Number(entryAmount);
    if (entryMobile.replace(/\D/g, '').length !== 10 || !amount || amount <= 0) {
      setMsg('Enter valid 10-digit mobile and amount');
      return;
    }
    try {
      await callApi({
        action: 'udhaar-add',
        customer_mobile: entryMobile.replace(/\D/g, ''),
        customer_name: entryName,
        village: 'Areth',
        kind: entryKind,
        amount,
        note: entryNote || null,
      });
      setEntryMobile('');
      setEntryName('');
      setEntryAmount('');
      setEntryNote('');
      loadUdhaar();
    } catch {
      setMsg('Could not save entry');
    }
  }

  async function saveBanner(slides: { gu: string; hi: string }[]) {
    try {
      await callApi({ action: 'set-banner', slides });
      onBannerChange(slides);
      setMsg('Saved');
    } catch {
      setMsg('Save failed');
    }
  }

  async function saveVillages(list: string[]) {
    try {
      await callApi({ action: 'set-villages', villages: list });
      onVillagesChange(list);
      setMsg('Saved');
    } catch {
      setMsg('Save failed');
    }
  }

  const balances = new Map<string, number>();
  for (const e of [...entries].reverse()) {
    const cur = balances.get(e.customer_mobile) ?? 0;
    balances.set(e.customer_mobile, cur + (e.kind === 'debit' ? Number(e.amount) : -Number(e.amount)));
  }

  const TAB_LABELS: { key: Tab; label: string; icon?: typeof Megaphone }[] = [
    { key: 'prices', label: t('price', lang) },
    { key: 'orders', label: t('ordersAdmin', lang) },
    { key: 'banner', label: t('bannerEditor', lang), icon: Megaphone },
    { key: 'villages', label: t('villageManager', lang), icon: MapPin },
    { key: 'udhaar', label: t('udhaarKhata', lang) },
    { key: 'add', label: t('addVeg', lang) },
    { key: 'settings', label: t('settings', lang), icon: Settings },
  ];

  return (
    <div className="border-t-4 border-green-700 bg-white px-4 py-4">
      <h2 className="mb-3 text-lg font-bold text-gray-900">{t('adminMode', lang)}</h2>

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {TAB_LABELS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ${
              tab === key ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            {Icon && <Icon size={13} />}
            {label}
          </button>
        ))}
      </div>

      {msg && <div className="mb-3 rounded-xl bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-800">{msg}</div>}

      {tab === 'prices' && (
        <div className="space-y-2">
          {vegetables.map((veg) => (
            <VegEditRow
              key={veg.id}
              veg={veg}
              lang={lang}
              saving={savingId === veg.id}
              onSave={(patch) => updateVeg(veg.id, patch)}
              onDelete={() => removeVeg(veg.id)}
            />
          ))}
        </div>
      )}

      {tab === 'orders' && <OrdersAdminInner lang={lang} pin={pin} />}

      {tab === 'banner' && <BannerEditor lang={lang} slides={bannerSlides} onSave={saveBanner} />}

      {tab === 'villages' && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500">{t('villageManager', lang)}</p>
          {villages.map((v, i) => (
            <div key={v} className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
              <span className="text-sm font-semibold text-gray-800">{v}</span>
              <button
                onClick={() => saveVillages(villages.filter((_, idx) => idx !== i))}
                className="rounded-lg bg-red-100 p-1.5 text-red-600"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              value={newVillage}
              onChange={(e) => setNewVillage(e.target.value)}
              placeholder={t('enterVillageName', lang)}
              className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              onClick={() => {
                const v = newVillage.trim();
                if (v && !villages.includes(v)) {
                  saveVillages([...villages, v]);
                  setNewVillage('');
                }
              }}
              className="rounded-xl bg-green-600 px-3 py-2 text-sm font-bold text-white"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      )}

      {tab === 'udhaar' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 p-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                value={entryMobile}
                onChange={(e) => setEntryMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder={t('selectCustomer', lang)}
                inputMode="numeric"
                className="rounded-lg border border-gray-300 px-2 py-2 text-sm"
              />
              <input
                value={entryName}
                onChange={(e) => setEntryName(e.target.value)}
                placeholder={t('customerName', lang)}
                className="rounded-lg border border-gray-300 px-2 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value.replace(/\D/g, ''))}
                placeholder="₹"
                inputMode="numeric"
                className="rounded-lg border border-gray-300 px-2 py-2 text-sm"
              />
              <select
                value={entryKind}
                onChange={(e) => setEntryKind(e.target.value as 'debit' | 'credit')}
                className="rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm"
              >
                <option value="debit">{t('given', lang)}</option>
                <option value="credit">{t('received', lang)}</option>
              </select>
              <button
                onClick={addUdhaarEntry}
                className="rounded-lg bg-green-600 py-2 text-sm font-bold text-white"
              >
                {t('addEntry', lang)}
              </button>
            </div>
            <input
              value={entryNote}
              onChange={(e) => setEntryNote(e.target.value)}
              placeholder={t('note', lang)}
              className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm"
            />
          </div>

          {balances.size === 0 && <p className="text-sm text-gray-500">{t('noUdhaar', lang)}</p>}
          {[...balances.entries()].map(([mob, bal]) => (
            <div key={mob} className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
              <div>
                <div className="text-sm font-bold text-gray-900">{mob}</div>
                <div className="text-xs text-gray-500">{entries.filter((e) => e.customer_mobile === mob).length} entries</div>
              </div>
              <div className={`text-base font-extrabold ${bal > 0 ? 'text-red-600' : 'text-green-700'}`}>
                ₹{Math.max(bal, 0)}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'add' && (
        <div className="space-y-2">
          <input value={newVeg.gu_name} onChange={(e) => setNewVeg({ ...newVeg, gu_name: e.target.value })} placeholder={t('newGuName', lang)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
          <input value={newVeg.hi_name} onChange={(e) => setNewVeg({ ...newVeg, hi_name: e.target.value })} placeholder={t('newHiName', lang)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
          <input value={newVeg.en_name} onChange={(e) => setNewVeg({ ...newVeg, en_name: e.target.value })} placeholder={t('newEnName', lang)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input value={newVeg.price} onChange={(e) => setNewVeg({ ...newVeg, price: e.target.value.replace(/\D/g, '') })} placeholder={t('newPrice', lang)} inputMode="numeric" className="rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
            <select value={newVeg.unit} onChange={(e) => setNewVeg({ ...newVeg, unit: e.target.value })} className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm">
              <option value="kg">₹/kg</option>
              <option value="250g">₹/250g</option>
              <option value="gaddi">₹/gaddi</option>
            </select>
          </div>
          <select value={newVeg.category} onChange={(e) => setNewVeg({ ...newVeg, category: e.target.value })} className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm">
            <option value="daily">{t('searchVeg', lang)}: Daily</option>
            <option value="leafy">Leafy</option>
            <option value="fruits">Fruits</option>
          </select>
          <input value={newVeg.image_url} onChange={(e) => setNewVeg({ ...newVeg, image_url: e.target.value })} placeholder={t('imageUrl', lang)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
          <button onClick={addVeg} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-bold text-white">
            <Plus size={16} /> {t('addVeg', lang)}
          </button>
        </div>
      )}

      {tab === 'settings' && <SettingsTab lang={lang} pin={pin} />}
    </div>
  );
}

function OrdersAdminInner({ lang, pin }: { lang: Lang; pin: string }) {
  const [OrdersAdmin_, setOrdersAdmin_] = useState<typeof import('@/components/OrdersAdmin').default | null>(null);
  useEffect(() => {
    import('@/components/OrdersAdmin').then((m) => setOrdersAdmin_(m.default));
  }, []);
  if (!OrdersAdmin_) return <Loader2 size={18} className="mx-auto my-3 animate-spin text-green-700" />;
  return <OrdersAdmin_ lang={lang} pin={pin} />;
}

function BannerEditor({ lang, slides, onSave }: {
  lang: Lang;
  slides: { gu: string; hi: string }[];
  onSave: (slides: { gu: string; hi: string }[]) => void;
}) {
  const [local, setLocal] = useState(slides.length ? slides : [{ gu: '', hi: '' }]);

  return (
    <div className="space-y-3">
      {local.map((s, i) => (
        <div key={i} className="rounded-xl border border-gray-200 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500">Slide {i + 1}</span>
            {local.length > 1 && (
              <button onClick={() => setLocal(local.filter((_, idx) => idx !== i))} className="text-red-500">
                <Trash2 size={14} />
              </button>
            )}
          </div>
          <input
            value={s.gu}
            onChange={(e) => setLocal(local.map((x, idx) => (idx === i ? { ...x, gu: e.target.value } : x)))}
            placeholder="ગુજરાતી ટેક્સ્ટ"
            className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
          />
          <input
            value={s.hi}
            onChange={(e) => setLocal(local.map((x, idx) => (idx === i ? { ...x, hi: e.target.value } : x)))}
            placeholder="हिंदी टेक्स्ट"
            className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setLocal([...local, { gu: '', hi: '' }])} className="rounded-xl bg-gray-100 py-2 text-sm font-bold text-gray-700">
          <Plus size={14} className="inline" /> Slide
        </button>
        <button onClick={() => onSave(local)} className="rounded-xl bg-green-600 py-2 text-sm font-bold text-white">
          {t('save', lang)}
        </button>
      </div>
    </div>
  );
}

function SettingsTab({ lang, pin }: { lang: Lang; pin: string }) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function changePin() {
    if (!/^\d{4}$/.test(newPin)) {
      setMsg(t('newPin', lang));
      return;
    }
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'change-pin', current_pin: currentPin, new_pin: newPin }),
    });
    if (res.ok) {
      setMsg(t('pinChanged', lang));
      setCurrentPin('');
      setNewPin('');
    } else {
      setMsg(t('wrongCredentials', lang));
    }
  }

  return (
    <div className="space-y-2">
      <div className="rounded-xl border border-gray-200 p-3 space-y-2">
        <p className="text-xs font-bold text-gray-500">{t('changePin', lang)}</p>
        <input
          value={currentPin}
          onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder={t('currentPin', lang)}
          type="password"
          inputMode="numeric"
          className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm"
        />
        <input
          value={newPin}
          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder={t('newPin', lang)}
          type="password"
          inputMode="numeric"
          className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm"
        />
        <button onClick={changePin} className="w-full rounded-lg bg-green-600 py-2 text-sm font-bold text-white">
          {t('save', lang)}
        </button>
      </div>
      {msg && <p className="text-sm text-green-800">{msg}</p>}
      <p className="text-xs text-gray-400">PIN session: ••••</p>
    </div>
  );
}

function VegEditRow({ veg, lang, saving, onSave, onDelete }: {
  veg: Vegetable;
  lang: Lang;
  saving: boolean;
  onSave: (patch: Record<string, unknown>) => void;
  onDelete: () => void;
}) {
  const [price, setPrice] = useState(String(veg.price));
  const [unit, setUnit] = useState<Unit>(veg.unit);
  const [originalPrice, setOriginalPrice] = useState(veg.original_price ? String(veg.original_price) : '');
  const [discountTag, setDiscountTag] = useState(veg.discount_tag ?? '');
  const dirty =
    price !== String(veg.price) ||
    unit !== veg.unit ||
    originalPrice !== (veg.original_price ? String(veg.original_price) : '') ||
    discountTag !== (veg.discount_tag ?? '');

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-2">
      <div className="flex items-center gap-2">
        <img src={veg.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-gray-900 truncate">{veg.gu_name} / {veg.hi_name}</div>
          <div className="mt-1 flex items-center gap-1">
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              className="w-14 rounded-lg border border-gray-300 px-2 py-1 text-sm"
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
              className="rounded-lg border border-gray-300 bg-white px-1.5 py-1 text-xs"
            >
              <option value="kg">₹/kg</option>
              <option value="250g">₹/250g</option>
              <option value="gaddi">₹/gaddi</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <button
            onClick={() => onSave({ in_stock: !veg.in_stock })}
            className={`rounded-lg px-2 py-1 text-[11px] font-bold text-white ${veg.in_stock ? 'bg-green-600' : 'bg-red-600'}`}
          >
            {veg.in_stock ? t('inStock', lang) : t('outOfStock', lang)}
          </button>
          <div className="flex gap-1">
            <button
              onClick={() =>
                onSave({
                  price: Number(price),
                  unit,
                  original_price: originalPrice ? Number(originalPrice) : null,
                  discount_tag: discountTag || null,
                })
              }
              disabled={!dirty || saving}
              className="flex-1 rounded-lg bg-gray-900 px-2 py-1 text-[11px] font-bold text-white disabled:opacity-40"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            </button>
            <button onClick={onDelete} className="rounded-lg bg-red-100 px-2 py-1 text-red-600">
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
      <div className="mt-1.5 flex items-center gap-1">
        <input
          value={originalPrice}
          onChange={(e) => setOriginalPrice(e.target.value.replace(/\D/g, ''))}
          placeholder={t('originalPrice', lang)}
          inputMode="numeric"
          className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-xs"
        />
        <input
          value={discountTag}
          onChange={(e) => setDiscountTag(e.target.value)}
          placeholder={t('discountTag', lang)}
          className="flex-1 rounded-lg border border-gray-300 px-2 py-1 text-xs"
        />
      </div>
    </div>
  );
}
