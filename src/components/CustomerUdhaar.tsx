import { useEffect, useState } from 'react';
import { Lang } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Loader2 } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shop-api`;

interface Props {
  lang: Lang;
  mobile: string;
}

interface UdhaarEntry {
  id: string;
  kind: 'debit' | 'credit';
  amount: number;
  note: string | null;
  created_at: string;
}

export default function CustomerUdhaar({ lang, mobile }: Props) {
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<UdhaarEntry[]>([]);
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'my-udhaar', mobile }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'failed');
        if (!cancelled) {
          setEntries(data.entries ?? []);
          setBalance(data.balance ?? 0);
        }
      } catch {
        if (!cancelled) setError('Could not load balance');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mobile]);

  if (loading) {
    return <Loader2 size={20} className="mx-auto my-4 animate-spin text-green-700" />;
  }
  if (error) return <p className="my-4 text-center text-sm text-red-600">{error}</p>;

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <h3 className="text-sm font-bold text-gray-900">{t('myUdhaar', lang)}</h3>
      <div className="mt-2 rounded-xl bg-green-50 p-3 text-center">
        <div className="text-xs text-gray-600">{t('youOwe', lang)}</div>
        <div className="text-2xl font-extrabold text-green-700">₹{balance}</div>
      </div>
      {entries.length === 0 ? (
        <p className="mt-3 text-center text-sm text-gray-500">{t('noUdhaar', lang)}</p>
      ) : (
        <div className="mt-3 space-y-1">
          {entries.slice(0, 20).map((e) => (
            <div key={e.id} className="flex items-center justify-between text-sm">
              <span className="text-gray-600">{new Date(e.created_at).toLocaleDateString('gu-IN')}</span>
              <span className={e.kind === 'debit' ? 'text-red-600 font-semibold' : 'text-green-700 font-semibold'}>
                {e.kind === 'debit' ? '+' : '-'}₹{e.amount}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
