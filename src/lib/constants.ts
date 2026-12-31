export const SHOP = {
  nameEn: 'Ajay Vegetables Areth',
  nameGu: 'અજય વેજીટેબલ્સ - અરેઠ',
  phone: '916351011952',
  phoneLocal: '6351011952',
  area: 'Areth',
};

export const DEFAULT_VILLAGES = [
  { en: 'Areth', gu: 'અરેઠ', hi: 'अरेठ' },
  { en: 'Fali', gu: 'ફળી', hi: 'फली' },
  { en: 'Chandanpur', gu: 'ચંદનપુર', hi: 'चंदनपुर' },
  { en: 'Zaranpara', gu: 'ઝરાણપરા', hi: 'ज़राणपरा' },
  { en: 'Naren', gu: 'નારેણ', hi: 'नारेण' },
  { en: 'Kharoli', gu: 'ખરોલી', hi: 'खरोली' },
  { en: 'Gavachi', gu: 'ગવાછી', hi: 'गवाछी' },
] as const;

export const VILLAGES = DEFAULT_VILLAGES;

export type VegCategory = 'daily' | 'leafy' | 'fruits';

export const CATEGORIES: { key: VegCategory | 'all'; gu: string; hi: string }[] = [
  { key: 'all', gu: 'બધા', hi: 'सभी' },
  { key: 'daily', gu: 'રોજિંદા શાકભાજી', hi: 'रोज़ की सब्ज़ियाँ' },
  { key: 'leafy', gu: 'પાંદડાવાળા શાકભાજી', hi: 'पत्तेदार सब्ज़ियाँ' },
  { key: 'fruits', gu: 'ફળો', hi: 'फल' },
];

export const DEFAULT_BANNER_SLIDES: { gu: string; hi: string }[] = [
  { gu: '🎉 આજની ખાસ ઓફર! ₹100 થી વધુના ઓર્ડર પર ફ્રી હોમ ડિલિવરી', hi: '🎉 आज का खास ऑफर! ₹100 से ज़्यादा के ऑर्डर पर फ्री होम डिलीवरी' },
  { gu: '🥬 તાજા શાકભાજી કોમ્બો પેક - 15% સુધીની ખાસ છૂટ!', hi: '🥬 ताज़ी सब्ज़ियों के कॉम्बो पैक - 15% तक की खास छूट!' },
  { gu: '🎊 લગ્ન અને પ્રસંગના બલ્ક ઓર્ડર પર સ્પેશિયલ હોલસેલ ભાવ', hi: '🎊 शादी और प्रोग्राम के बल्क ऑर्डर पर स्पेशल होलसेल भाव' },
];

export type DeliverySlot = 'morning' | 'evening';

export type OrderStatus = 'confirmed' | 'packing' | 'out_for_delivery' | 'delivered';

export const ORDER_STATUS_FLOW: OrderStatus[] = ['confirmed', 'packing', 'out_for_delivery', 'delivered'];

export const OWNER_MOBILE = '6351011952';
export const OWNER_PIN = '7890';

export type Lang = 'gu' | 'hi';

export type Unit = 'kg' | '250g' | 'gaddi';

export interface Vegetable {
  id: string;
  gu_name: string;
  hi_name: string;
  en_name: string;
  price: number;
  unit: Unit;
  image_url: string;
  in_stock: boolean;
  sort_order: number;
  category?: VegCategory;
  original_price?: number | null;
  discount_tag?: string | null;
}

export interface CartItem {
  vegetable: Vegetable;
  grams: number;
  amount: number;
}

export interface OrderRow {
  id: string;
  customer_mobile: string;
  customer_name: string;
  village: string;
  landmark: string | null;
  photo_url: string | null;
  gps_url: string | null;
  payment_mode: 'cash' | 'udhaar';
  total_amount: number;
  items: { name: string; weight: string; amount: number }[];
  created_at: string;
}

export interface UdhaarEntry {
  id: string;
  customer_mobile: string;
  kind: 'debit' | 'credit';
  amount: number;
  note: string | null;
  created_by: string;
  created_at: string;
}

export const UNIT_LABEL: Record<Lang, Record<Unit, string>> = {
  gu: { kg: 'કિલો', '250g': '૨૫૦ ગ્રામ', gaddi: 'ગડ્ડી' },
  hi: { kg: 'किलो', '250g': '२५० ग्राम', gaddi: 'गड्डी' },
};

export const WEIGHT_OPTIONS = [250, 500, 1000, 1500, 2000, 3000, 5000];

export const ORDER_TRACKING_PIN = '1234';

export const FREE_DELIVERY_MIN = 100;
export const DELIVERY_CHARGE = 10;

export function unitPriceLabel(v: Vegetable): string {
  if (v.unit === 'kg') return `₹${v.price}/kg`;
  if (v.unit === '250g') return `₹${v.price}/250g`;
  return `₹${v.price}/gaddi`;
}

export function amountFor(v: Vegetable, grams: number): number {
  if (v.unit === 'kg') return Math.round((v.price * grams) / 1000 * 100) / 100;
  if (v.unit === '250g') return Math.round((v.price * grams) / 250 * 100) / 100;
  return v.price;
}

export function weightLabel(grams: number): string {
  if (grams < 1000) return `${grams}g`;
  return `${grams / 1000}kg`;
}
