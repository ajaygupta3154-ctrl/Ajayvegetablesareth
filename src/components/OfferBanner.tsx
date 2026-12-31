import { useEffect, useRef, useState } from 'react';
import { Lang } from '@/lib/constants';

export interface BannerSlide {
  gu: string;
  hi: string;
}

interface Props {
  lang: Lang;
  slides: BannerSlide[];
}

const FALLBACK: BannerSlide[] = [
  { gu: '🎉 આજની ખાસ ઓફર! ₹100 થી વધુના ઓર્ડર પર ફ્રી હોમ ડિલિવરી', hi: '🎉 आज का खास ऑफर! ₹100 से ज़्यादा के ऑर्डर पर फ्री होम डिलीवरी' },
  { gu: '🥬 તાજા શાકભાજી કોમ્બો પેક - 15% સુધીની ખાસ છૂટ!', hi: '🥬 ताज़ी सब्ज़ियों के कॉम्बो पैक - 15% तक की खास छूट!' },
  { gu: '🎊 લગ્ન અને પ્રસંગના બલ્ક ઓર્ડર પર સ્પેશિયલ હોલસેલ ભાવ', hi: '🎊 शादी और प्रोग्राम के बल्क ऑर्डर पर स्पेशल होलसेल भाव' },
];

const GRADIENTS = [
  'from-orange-500 via-red-500 to-rose-600',
  'from-emerald-500 via-green-600 to-teal-600',
  'from-amber-500 via-orange-600 to-red-600',
];

export default function OfferBanner({ lang, slides }: Props) {
  const list = slides.length > 0 ? slides : FALLBACK;
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    if (list.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % list.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [list.length]);

  function onTouchStart(e: React.TouchEvent) {
    touchStart.current = e.touches[0].clientX;
  }

  function onTouchEnd(e: React.TouchEvent) {
    if (touchStart.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(delta) > 40) {
      setIndex((i) => (i + (delta < 0 ? 1 : -1) + list.length) % list.length);
    }
    touchStart.current = null;
  }

  return (
    <div className="px-4 pt-3">
      <div
        className="relative overflow-hidden rounded-2xl"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {list.map((slide, i) => (
            <div
              key={i}
              className={`w-full flex-shrink-0 bg-gradient-to-r ${GRADIENTS[i % GRADIENTS.length]} px-4 py-3`}
            >
              <p className="text-center text-sm font-bold leading-snug text-white drop-shadow-sm">
                {lang === 'gu' ? slide.gu : slide.hi}
              </p>
            </div>
          ))}
        </div>
        {list.length > 1 && (
          <div className="absolute bottom-1.5 left-0 right-0 flex justify-center gap-1">
            {list.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-white' : 'w-1.5 bg-white/50'}`}
                aria-label={`slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
