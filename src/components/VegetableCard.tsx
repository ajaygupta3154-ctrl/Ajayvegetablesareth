import { useState } from 'react';
import { Lang, Vegetable, CartItem, WEIGHT_OPTIONS, amountFor, weightLabel, unitPriceLabel, UNIT_LABEL } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { Plus, Check } from 'lucide-react';

interface Props {
  veg: Vegetable;
  lang: Lang;
  onAdd: (item: CartItem) => void;
}

export default function VegetableCard({ veg, lang, onAdd }: Props) {
  const [grams, setGrams] = useState(1000);
  const [added, setAdded] = useState(false);

  const name = lang === 'gu' ? veg.gu_name : veg.hi_name;
  const altName = lang === 'gu' ? veg.hi_name : veg.gu_name;
  const hasDiscount = !!veg.discount_tag && veg.original_price && veg.original_price > veg.price;
  const amount = amountFor(veg, grams);

  function handleAdd() {
    onAdd({ vegetable: veg, grams, amount });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <div className={`rounded-2xl overflow-hidden bg-white shadow-sm border ${veg.in_stock ? 'border-gray-100' : 'border-gray-200 opacity-80'}`}>
      <div className="relative aspect-[4/3] bg-gray-100">
        <img
          src={veg.image_url}
          alt={name}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover ${veg.in_stock ? '' : 'grayscale'}`}
        />
        <span
          className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
            veg.in_stock ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {veg.in_stock ? t('inStock', lang) : t('outOfStock', lang)}
        </span>
        {hasDiscount && (
          <span className="absolute top-2 left-2 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
            {veg.discount_tag}
          </span>
        )}
      </div>

      <div className="p-2.5">
        <div className="flex items-baseline justify-between gap-1">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-gray-900 leading-tight truncate">{name}</h3>
            <p className="text-[11px] text-gray-500 truncate">{altName}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="flex items-baseline gap-1">
              {hasDiscount && (
                <span className="text-[11px] text-gray-400 line-through">₹{veg.original_price}</span>
              )}
              <div className={`text-base font-extrabold ${hasDiscount ? 'text-orange-600' : 'text-green-700'}`}>₹{veg.price}</div>
            </div>
            <div className="text-[10px] text-gray-500">{UNIT_LABEL[lang][veg.unit]}</div>
          </div>
        </div>

        {veg.in_stock ? (
          <>
            <div className="mt-2 flex flex-wrap gap-1">
              {WEIGHT_OPTIONS.map((g) => (
                <button
                  key={g}
                  onClick={() => setGrams(g)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold border transition-colors ${
                    grams === g
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-white text-gray-700 border-gray-300 active:bg-gray-100'
                  }`}
                >
                  {weightLabel(g)}
                </button>
              ))}
            </div>
            <button
              onClick={handleAdd}
              className={`mt-2 w-full flex items-center justify-center gap-1 rounded-xl py-2 text-sm font-bold text-white active:scale-[0.98] transition-all ${
                added ? 'bg-green-800' : 'bg-green-600'
              }`}
            >
              {added ? <Check size={16} /> : <Plus size={16} />}
              {added ? t('added', lang) : `${t('addToCart', lang)} · ₹${amount}`}
            </button>
          </>
        ) : (
          <div className="mt-2 rounded-xl bg-gray-100 py-2 text-center text-sm font-semibold text-gray-500">
            {t('outOfStock', lang)}
          </div>
        )}
      </div>
    </div>
  );
}
