import { Vegetable } from './constants';

const NUM_WORDS: Record<string, number> = {
  // Hindi / general (shared with Gujarati where identical)
  ek: 1, do: 2, be: 2, teen: 3, tran: 3, char: 4, charr: 4, panch: 5, paanch: 5,
  chah: 6, che: 6, chha: 6, saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, nav: 9,
  das: 10, bees: 20, vis: 20,
  adhi: 0.5, pauno: 0.25, paav: 0.25, savo: 1.25, sava: 1.25, dedh: 1.5, dhai: 2.5, adhya: 0.5,
};

const UNIT_WORDS = ['kilo', 'kg', 'kilogram', 'kila', 'gram', 'grams', 'garam', 'gm', 'g', 'paav', 'pav', 'adhi kilo', 'half'];

interface ParsedItem {
  veg: Vegetable;
  grams: number;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
}

function matchVegetable(chunk: string, vegetables: Vegetable[]): Vegetable | null {
  let best: { veg: Vegetable; len: number } | null = null;
  for (const veg of vegetables) {
    const keys = [veg.en_name.toLowerCase(), veg.hi_name, veg.gu_name];
    for (const key of keys) {
      if (chunk.includes(key) && (!best || key.length > best.len)) {
        best = { veg, len: key.length };
      }
    }
  }
  return best?.veg ?? null;
}

export function parseVoiceOrder(transcript: string, vegetables: Vegetable[]): ParsedItem[] {
  const text = normalize(transcript);
  const results: ParsedItem[] = [];
  const chunks = text.split(/,|\band\b|અને|और|\+/);

  for (const chunk of chunks) {
    const veg = matchVegetable(chunk, vegetables);
    if (!veg) continue;

    let grams = 1000;
    const numMatch = chunk.match(/(\d+(?:\.\d+)?)\s*(kilo|kg|gram|grams|garam|gm|g)?/);
    let matched = false;
    if (numMatch && numMatch[1]) {
      const n = parseFloat(numMatch[1]);
      const unit = numMatch[2] ?? 'kilo';
      if (unit.startsWith('k')) grams = Math.round(n * 1000);
      else if (unit.startsWith('g')) grams = Math.round(n);
      else grams = Math.round(n * 1000);
      matched = true;
    }
    if (!matched) {
      for (const [word, val] of Object.entries(NUM_WORDS)) {
        if (new RegExp(`\\b${word}\\b`).test(chunk)) {
          if (['paav', 'pauno', 'pauno', 'adhya', 'adhi'].includes(word)) grams = 250;
          else if (word === 'adhi' ) grams = 500;
          else if (word === 'dedh') grams = 1500;
          else if (word === 'savo') grams = 1250;
          else if (word === 'dhai') grams = 2500;
          else grams = Math.round(val * 1000);
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      if (/paav|pav/.test(chunk)) grams = 250;
      else if (/adhi|half/.test(chunk)) grams = 500;
    }

    results.push({ veg, grams });
  }
  return results;
}
