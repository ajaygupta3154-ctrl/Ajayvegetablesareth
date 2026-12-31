import { useState } from 'react';
import { Lang, SHOP, VILLAGES } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { PartyPopper, Send, X } from 'lucide-react';

interface Props {
  lang: Lang;
  open: boolean;
  onClose: () => void;
}

const EVENT_TYPES = ['marriage', 'party', 'bhajan'] as const;

export default function BulkOrderForm({ lang, open, onClose }: Props) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventType, setEventType] = useState<(typeof EVENT_TYPES)[number]>('marriage');
  const [village, setVillage] = useState('');
  const [guests, setGuests] = useState('');
  const [items, setItems] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function send() {
    if (!name.trim() || !/^\d{10}$/.test(mobile) || !eventDate || !village || !items.trim()) {
      setError(t('nameRequired', lang));
      return;
    }
    setError(null);
    const typeLabel = t(EVENT_TYPES.indexOf(eventType) === 0 ? 'marriage' : eventType === 'party' ? 'party' : 'bhajan', lang);
    const lines = [
      `*${SHOP.nameEn} - ${t('shaadiOrder', lang)}*`,
      '',
      `👤 ${t('customerName', lang)}: ${name}`,
      `📱 ${t('mobileNumber', lang)}: ${mobile}`,
      `📅 ${t('eventDate', lang)}: ${eventDate}`,
      `🎉 ${t('eventType', lang)}: ${typeLabel}`,
      `🏘️ ${t('village', lang)}: ${village}`,
      `👥 ${t('guests', lang)}: ${guests}`,
      '',
      `*${t('bulkItems', lang)}:*`,
      items,
    ];
    const url = `https://wa.me/${SHOP.phone}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-50">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <PartyPopper size={18} className="text-amber-600" /> {t('shaadiTitle', lang)}
        </h2>
        <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">
          <X size={20} />
        </button>
      </div>

      <div className="mx-auto max-w-lg space-y-3 px-4 py-4 pb-10">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('customerName', lang)} *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('mobileNumber', lang)} *</label>
          <input value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('eventDate', lang)} *</label>
          <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('eventType', lang)}</label>
          <div className="grid grid-cols-3 gap-2">
            {EVENT_TYPES.map((ev) => (
              <button
                key={ev}
                onClick={() => setEventType(ev)}
                className={`rounded-xl border-2 py-2 text-sm font-bold ${eventType === ev ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'}`}
              >
                {t(ev === 'marriage' ? 'marriage' : ev === 'party' ? 'party' : 'bhajan', lang)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('village', lang)} / {t('landmark', lang)} *</label>
          <select value={village} onChange={(e) => setVillage(e.target.value)} className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base focus:border-green-600 focus:outline-none">
            <option value="">-- {t('villageRequired', lang)} --</option>
            {VILLAGES.map((v) => (
              <option key={v.en} value={v.en}>{lang === 'gu' ? v.gu : v.hi}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('guests', lang)}</label>
          <input value={guests} onChange={(e) => setGuests(e.target.value.replace(/\D/g, '').slice(0, 5))} inputMode="numeric" className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('bulkItems', lang)} *</label>
          <textarea
            value={items}
            onChange={(e) => setItems(e.target.value)}
            rows={5}
            placeholder={lang === 'gu' ? 'જેમ કે: બટાકા 20 કિલો, ટામેટા 15 કિલો, ડુંગળી 2 મણ...' : 'जैसे: आलू 20 किलो, टमाटर 15 किलो, प्याज 2 मण...'}
            className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-green-600 focus:outline-none"
          />
        </div>

        {error && <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}

        <button onClick={send} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 py-4 text-base font-bold text-white active:scale-[0.98]">
          <Send size={20} /> {t('sendBulk', lang)}
        </button>
      </div>
    </div>
  );
}
