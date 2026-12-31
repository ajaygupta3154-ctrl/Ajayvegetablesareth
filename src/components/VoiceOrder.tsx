import { useEffect, useState } from 'react';
import { Lang, Vegetable, CartItem, amountFor, weightLabel } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { parseVoiceOrder } from '@/lib/voiceParser';
import { Mic, MicOff } from 'lucide-react';

interface Props {
  lang: Lang;
  vegetables: Vegetable[];
  onAdd: (item: CartItem) => void;
}

export default function VoiceOrder({ lang, vegetables, onAdd }: Props) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const rec = new SR();
    rec.lang = lang === 'gu' ? 'gu-IN' : 'hi-IN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const transcript = Array.from(e.results).map((r: any) => r[0].transcript).join(' ');
      handleTranscript(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setRecognition(rec);
  }, [lang, vegetables]);

  function handleTranscript(transcript: string) {
    const parsed = parseVoiceOrder(transcript, vegetables);
    if (parsed.length === 0) {
      setFeedback(t('voiceNothingFound', lang));
      return;
    }
    for (const p of parsed) {
      onAdd({
        vegetable: p.veg,
        grams: p.grams,
        amount: amountFor(p.veg, p.grams),
      });
    }
    setFeedback(
      parsed.map((p) => `${p.veg.gu_name} ${weightLabel(p.grams)}`).join(', ') +
        ' - ' + t('added', lang),
    );
  }

  function start() {
    if (!recognition) return;
    setFeedback(null);
    try {
      recognition.lang = lang === 'gu' ? 'gu-IN' : 'hi-IN';
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  return (
    <div className="px-4 py-3">
      <button
        onClick={start}
        disabled={!supported || listening}
        className={`w-full flex items-center gap-3 rounded-2xl p-4 shadow-sm active:scale-[0.98] transition-transform ${
          listening ? 'bg-red-600 text-white' : 'bg-green-600 text-white'
        } ${!supported ? 'opacity-60' : ''}`}
      >
        <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
          {listening ? <MicOff size={24} /> : <Mic size={24} />}
        </div>
        <div className="text-right flex-1 text-right" dir="auto">
          <div className="font-bold text-base">
            {listening ? t('listening', lang) : t('voiceOrder', lang)}
          </div>
          <div className="text-xs opacity-90">{supported ? t('voiceHint', lang) : t('voiceNotSupported', lang)}</div>
        </div>
      </button>
      {feedback && (
        <div className="mt-2 rounded-xl bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-800">
          {feedback}
        </div>
      )}
    </div>
  );
}
