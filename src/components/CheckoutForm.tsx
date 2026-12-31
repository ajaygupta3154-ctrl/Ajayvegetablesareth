import { useState } from 'react';
import { Lang, CartItem, weightLabel, SHOP, FREE_DELIVERY_MIN, DELIVERY_CHARGE } from '@/lib/constants';
import { t, T } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { Camera, MapPin, Send, Loader2 } from 'lucide-react';

interface Props {
  lang: Lang;
  cart: CartItem[];
  savedCustomer: { name: string; mobile: string; village: string; landmark: string } | null;
  onDone: () => void;
}

const VILLAGE_OPTIONS = ['Areth', 'Fali', 'Chandanpur', 'Zarphan', 'Naren', 'Kharoli', 'Gavachi'];

export default function CheckoutForm({ lang, cart, savedCustomer, onDone }: Props) {
  const [name, setName] = useState(savedCustomer?.name ?? '');
  const [mobile, setMobile] = useState(savedCustomer?.mobile ?? '');
  const [village, setVillage] = useState(savedCustomer?.village ?? '');
  const [otherVillage, setOtherVillage] = useState('');
  const [landmark, setLandmark] = useState(savedCustomer?.landmark ?? '');
  const [slot, setSlot] = useState<'morning' | 'evening' | ''>('');
  const [payment, setPayment] = useState<'cash' | 'udhaar'>('cash');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [gpsUrl, setGpsUrl] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const subtotal = cart.reduce((s, i) => s + i.amount, 0);
  const freeDelivery = subtotal >= FREE_DELIVERY_MIN;
  const deliveryCharge = freeDelivery ? 0 : DELIVERY_CHARGE;
  const effectiveVillage = village === '__other__' ? otherVillage.trim() : village;
  const total = subtotal + deliveryCharge;

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhoto(f);
    setPhotoPreview(URL.createObjectURL(f));
  }

  function shareLocation() {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsUrl(`https://maps.google.com/?q=${latitude},${longitude}`);
        setGpsLoading(false);
      },
      () => {
        setError(t('gpsError', lang));
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function validate(): string | null {
    if (!name.trim()) return t('nameRequired', lang);
    if (!/^\d{10}$/.test(mobile.replace(/\D/g, ''))) return t('mobileRequired', lang);
    if (!village) return t('villageRequired', lang);
    if (village === '__other__' && !otherVillage.trim()) return t('villageRequired', lang);
    if (!slot) return t('slotRequired', lang);
    return null;
  }

  async function uploadPhoto(file: File): Promise<string | null> {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `house-photos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('order-photos').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) return null;
    const { data } = supabase.storage.from('order-photos').getPublicUrl(path);
    return data.publicUrl;
  }

  async function buildReceipt(): Promise<string> {
    const lines: string[] = [];
    lines.push(`*${SHOP.nameEn} - નવો ઓર્ડર*`);
    lines.push('');
    lines.push(`👤 ${t('customerName', lang)}: ${name}`);
    lines.push(`📱 ${t('mobileNumber', lang)}: ${mobile}`);
    lines.push(`🏘️ ${t('village', lang)}: ${effectiveVillage}`);
    lines.push(`⏰ ${t('deliverySlot', lang)}: ${slot === 'morning' ? t('morningSlot', lang) : t('eveningSlot', lang)}`);
    if (landmark.trim()) lines.push(`🏠 ${t('landmark', lang)}: ${landmark}`);
    if (gpsUrl) lines.push(`📍 GPS: ${gpsUrl}`);
    lines.push('');
    lines.push(`*${t('items', lang)}:*`);
    cart.forEach((item, i) => {
      const vname = lang === 'gu' ? item.vegetable.gu_name : item.vegetable.hi_name;
      lines.push(`${i + 1}. ${vname} - ${weightLabel(item.grams)} = ₹${item.amount}`);
    });
    lines.push('');
    lines.push(`${t('items', lang)}: ₹${subtotal}`);
    lines.push(`${t('deliveryCharge', lang)}: ${freeDelivery ? t('freeDelivery', lang) : `₹${DELIVERY_CHARGE}`}`);
    const payLabel = payment === 'cash' ? t('cashUpi', lang) : t('udhaar', lang);
    lines.push(`💳 ${t('paymentMode', lang)}: ${payLabel}`);
    lines.push(`*${t('total', lang)}: ₹${total}*`);
    return lines.join('\n');
  }

  async function handleSubmit() {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSending(true);
    try {
      let photoUrl: string | null = null;
      if (photo) photoUrl = await uploadPhoto(photo);

      await supabase.from('orders').insert({
        customer_mobile: mobile.replace(/\D/g, ''),
        customer_name: name.trim(),
        village: effectiveVillage,
        delivery_slot: slot,
        landmark: landmark.trim() || null,
        photo_url: photoUrl,
        gps_url: gpsUrl,
        payment_mode: payment,
        total_amount: total,
        delivery_charge: deliveryCharge,
        items: cart.map((i) => ({
          name: i.vegetable.gu_name,
          weight: weightLabel(i.grams),
          amount: i.amount,
        })),
      });

      await supabase.from('customers').upsert(
        {
          mobile: mobile.replace(/\D/g, ''),
          name: name.trim(),
          village: effectiveVillage,
          landmark: landmark.trim() || null,
        },
        { onConflict: 'mobile' },
      );

      const receipt = await buildReceipt();
      const waUrl = `https://wa.me/${SHOP.phone}?text=${encodeURIComponent(receipt)}`;
      window.open(waUrl, '_blank');
      onDone();
    } catch {
      setError('Could not save order. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-3 px-4 py-4">
      <h2 className="text-lg font-bold text-gray-900">{t('checkout', lang)}</h2>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('customerName', lang)} *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('mobileNumber', lang)} *</label>
        <input
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
          inputMode="numeric"
          className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('village', lang)} *</label>
        <select
          value={village}
          onChange={(e) => setVillage(e.target.value)}
          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
        >
          <option value="">-- {t('villageRequired', lang)} --</option>
          {VILLAGE_OPTIONS.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
          <option value="__other__">{t('otherVillage', lang)}</option>
        </select>
        {village === '__other__' && (
          <input
            value={otherVillage}
            onChange={(e) => setOtherVillage(e.target.value)}
            placeholder={t('enterVillageName', lang)}
            className="mt-2 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
          />
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('deliverySlot', lang)} *</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setSlot('morning')}
            className={`rounded-xl border-2 py-2.5 text-sm font-bold ${
              slot === 'morning' ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'
            }`}
          >
            ☀️ {t('morningSlot', lang)}
          </button>
          <button
            onClick={() => setSlot('evening')}
            className={`rounded-xl border-2 py-2.5 text-sm font-bold ${
              slot === 'evening' ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'
            }`}
          >
            🌆 {t('eveningSlot', lang)}
          </button>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('landmark', lang)}</label>
        <input
          value={landmark}
          onChange={(e) => setLandmark(e.target.value)}
          className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('paymentMode', lang)}</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setPayment('cash')}
            className={`rounded-xl border-2 py-2.5 text-sm font-bold ${
              payment === 'cash' ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'
            }`}
          >
            {t('cashUpi', lang)}
          </button>
          <button
            onClick={() => setPayment('udhaar')}
            className={`rounded-xl border-2 py-2.5 text-sm font-bold ${
              payment === 'udhaar' ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'
            }`}
          >
            {t('udhaar', lang)}
          </button>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('housePhoto', lang)}</label>
        {photoPreview ? (
          <div className="flex items-center gap-2">
            <img src={photoPreview} alt="" className="h-16 w-16 rounded-lg object-cover" />
            <span className="text-xs text-green-700">{t('photoSaved', lang)}</span>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-3 text-sm text-gray-600 active:bg-gray-50">
            <Camera size={18} />
            {t('housePhoto', lang)}
            <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} className="hidden" />
          </label>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">{t('gpsShare', lang)}</label>
        <button
          onClick={shareLocation}
          disabled={gpsLoading}
          className={`flex w-full items-center gap-2 rounded-xl border py-2.5 px-3 text-sm font-semibold ${
            gpsUrl ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-300 text-gray-700'
          }`}
        >
          {gpsLoading ? <Loader2 size={18} className="animate-spin" /> : <MapPin size={18} />}
          {gpsUrl ? t('gpsShared', lang) : t('shareLiveLocation', lang)}
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      <div className="mb-3 rounded-xl bg-green-50 border border-green-200 p-3">
        {freeDelivery ? (
          <div className="text-center text-sm font-bold text-green-700">{t('freeDelivery', lang)}</div>
        ) : (
          <div className="text-center text-xs font-semibold text-amber-800">
            {t('addMoreForFree', lang).replace('{n}', String(Math.ceil(FREE_DELIVERY_MIN - subtotal)))}
          </div>
        )}
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-gray-600">{t('items', lang)}</span>
          <span className="font-bold text-gray-900">₹{subtotal}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-sm">
          <span className="text-gray-600">{freeDelivery ? t('freeDelivery', lang) : t('deliveryCharge', lang)}</span>
          <span className={`font-bold ${freeDelivery ? 'text-green-700' : 'text-gray-900'}`}>
            {freeDelivery ? '₹0' : `₹${DELIVERY_CHARGE}`}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t pt-2">
          <span className="text-sm font-bold text-gray-900">{t('total', lang)}</span>
          <span className="text-lg font-extrabold text-green-700">₹{total}</span>
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={sending}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 py-4 text-base font-bold text-white active:scale-[0.98] disabled:opacity-70"
      >
        {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
        {t('sendWhatsApp', lang)}
      </button>
    </div>
  );
}
