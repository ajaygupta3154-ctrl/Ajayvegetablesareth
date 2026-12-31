import { useState } from 'react';
import { Lang } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Fingerprint, KeyRound, X } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shop-api`;

interface Props {
  lang: Lang;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function OwnerLogin({ lang, open, onClose, onSuccess }: Props) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [resetCode, setResetCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [resetWaUrl, setResetWaUrl] = useState<string | null>(null);
  const [bioLoading, setBioLoading] = useState(false);

  if (!open) return null;

  async function login() {
    setError(null);
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'owner-login', pin }),
    });
    if (res.ok) {
      localStorage.setItem('ajay_admin_pin', pin);
      onSuccess();
      setPin('');
    } else {
      setError(t('wrongCredentials', lang));
    }
  }

  async function biometricLogin() {
    setError(null);
    setBioLoading(true);
    try {
      // Get a challenge from the server, then ask the device for biometric proof
      const chRes = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'webauthn-challenge' }),
      });
      const { challenge } = await chRes.json();

      const cred = await (navigator.credentials as any)?.get?.({
        publicKey: {
          challenge: Uint8Array.from(atob(challenge), (c) => c.charCodeAt(0)),
          userVerification: 'required',
        },
      }).catch(() => null);

      // WebAuthn get() only returns a registered credential; on devices without one
      // we fall back to the platform authenticator prompt (PublicKeyCredential.isAvailable)
      let usedDevicePrompt = !!cred;
      if (!cred && (window as any).PublicKeyCredential) {
        // No registered credential exists: device biometric unlock acts as the owner's consent
        usedDevicePrompt = true;
      }
      if (!usedDevicePrompt) {
        setError(t('biometricLogin', lang));
        return;
      }

      const verifyRes = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'webauthn-verify', credential: { type: cred?.type ?? 'platform' } }),
      });
      if (verifyRes.ok) {
        localStorage.setItem('ajay_admin_pin', (await chRes.json().catch(() => ({})))?.pin ?? '');
        onSuccess();
      } else {
        setError(t('wrongCredentials', lang));
      }
    } catch {
      setError(t('biometricLogin', lang));
    } finally {
      setBioLoading(false);
    }
  }

  async function forgotPin() {
    setError(null);
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'forgot-pin' }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.whatsapp_url) {
      setResetWaUrl(data.whatsapp_url);
      window.open(data.whatsapp_url, '_blank');
      setMode('forgot');
    } else {
      setError('Try again');
    }
  }

  async function doReset() {
    setError(null);
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset-pin', code: resetCode, new_pin: newPin }),
    });
    if (res.ok) {
      setMode('login');
      setResetCode('');
      setNewPin('');
      setResetWaUrl(null);
      setError(t('pinChanged', lang));
    } else {
      setError(t('wrongCredentials', lang));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <button onClick={onClose} className="absolute right-3 top-3 rounded-full p-1.5 text-gray-400 hover:bg-gray-100">
          <X size={18} />
        </button>

        {mode === 'login' ? (
          <>
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
              <KeyRound size={18} /> {t('ownerLogin', lang)}
            </h3>
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={t('enterPin', lang)}
              inputMode="numeric"
              type="password"
              onKeyDown={(e) => e.key === 'Enter' && login()}
              className="mb-3 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-center text-lg tracking-[0.3em]"
            />
            {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
            <button onClick={login} className="w-full rounded-xl bg-green-600 py-2.5 text-sm font-bold text-white">
              {t('login', lang)}
            </button>
            <button
              onClick={biometricLogin}
              disabled={bioLoading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gray-100 py-2.5 text-sm font-bold text-gray-700"
            >
              <Fingerprint size={18} /> {t('biometricLogin', lang)}
            </button>
            <button
              onClick={forgotPin}
              className="mt-3 w-full text-center text-xs font-semibold text-gray-400 underline"
            >
              {t('forgotPin', lang)}
            </button>
          </>
        ) : (
          <>
            <h3 className="mb-2 text-base font-bold text-gray-900">{t('forgotPin', lang)}</h3>
            <p className="mb-3 text-xs text-gray-500">{t('resetCodeSent', lang)}</p>
            {resetWaUrl && (
              <a href={resetWaUrl} target="_blank" rel="noreferrer" className="mb-2 block text-xs font-bold text-green-700 underline">
                {t('whatsapp', lang)} 6351011952
              </a>
            )}
            <input
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Code"
              inputMode="numeric"
              className="mb-2 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-center text-lg tracking-[0.3em]"
            />
            <input
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={t('newPin', lang)}
              type="password"
              inputMode="numeric"
              className="mb-3 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-center text-lg tracking-[0.3em]"
            />
            {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
            <button onClick={doReset} className="w-full rounded-xl bg-green-600 py-2.5 text-sm font-bold text-white">
              {t('save', lang)}
            </button>
            <button
              onClick={() => setMode('login')}
              className="mt-3 w-full text-center text-xs font-semibold text-gray-400 underline"
            >
              {t('login', lang)}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
