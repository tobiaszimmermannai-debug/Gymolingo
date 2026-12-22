/** Shopping list: merges the same food, uses raw instead of cooked weights and sorts by aisle. */
import { addDays, type ISODate } from '../dates';
import { formatNumberDE } from '../format';
import type { FoodItem, MealEntry } from '../types';
import { FOOD_MAP } from './foods';

export interface ShoppingItem {
  id: string;
  name: string;
  /** null = no amount (typed in by hand) */
  grams: number | null;
  aisle: string;
  /** food reference, used for merging */
  ref: string | null;
  checked: boolean;
}

export const AISLES = ['Obst & Gemüse', 'Fleisch & Fisch', 'Kühlregal', 'Brot', 'Vorrat', 'Tiefkühl', 'Getränke', 'Sonstiges'] as const;

const AISLE_OF: Record<string, string> = {
  Gemüse: 'Obst & Gemüse',
  Obst: 'Obst & Gemüse',
  'Fleisch & Fisch': 'Fleisch & Fisch',
  'Wurst & Aufschnitt': 'Fleisch & Fisch',
  'Eier & Milchprodukte': 'Kühlregal',
  'Pflanzliches Protein': 'Kühlregal',
  'Brot & Backwaren': 'Brot',
  'Getreide & Beilagen': 'Vorrat',
  Hülsenfrüchte: 'Vorrat',
  Frühstück: 'Vorrat',
  'Nüsse & Samen': 'Vorrat',
  'Fette & Öle': 'Vorrat',
  'Aufstriche & Saucen': 'Vorrat',
  'Snacks & Süßes': 'Vorrat',
  Supplements: 'Vorrat',
  Getränke: 'Getränke',
};

/** cooked food → what you buy, with the weight factor */
const RAW: Record<string, [ref: string, factor: number]> = {
  'builtin:reis-gekocht': ['builtin:reis', 0.37],
  'builtin:nudeln-gekocht': ['builtin:nudeln', 0.42],
  'builtin:haehnchenbrust-gegart': ['builtin:haehnchenbrust', 1.35],
  'builtin:ruehrei': ['builtin:ei', 0.85],
};

/** sold by the piece: average weight and plural */
const PIECE: Record<string, [grams: number, one: string, many: string]> = {
  ei: [55, 'Stück', 'Stück'],
  eiklar: [33, 'Stück', 'Stück'],
  apfel: [150, 'Stück', 'Stück'],
  banane: [120, 'Stück', 'Stück'],
  orange: [180, 'Stück', 'Stück'],
  kiwi: [75, 'Stück', 'Stück'],
  tomate: [80, 'Stück', 'Stück'],
  gurke: [400, 'Stück', 'Stück'],
  paprika: [150, 'Stück', 'Stück'],
  zucchini: [250, 'Stück', 'Stück'],
  zwiebel: [70, 'Stück', 'Stück'],
  avocado: [140, 'Stück', 'Stück'],
  suesskartoffel: [250, 'Stück', 'Stück'],
  wrap: [62, 'Stück', 'Stück'],
  broetchen: [60, 'Stück', 'Stück'],
  vollkornbroetchen: [75, 'Stück', 'Stück'],
  'thunfisch-dose': [150, 'Dose', 'Dosen'],
  kidneybohnen: [250, 'Dose', 'Dosen'],
  kichererbsen: [240, 'Dose', 'Dosen'],
};

/** weight of one piece of a food that is sold by the piece */
export const pieceGrams = (ref: string): number | null => (ref.startsWith('builtin:') ? (PIECE[ref.slice(8)]?.[0] ?? null) : null);

const LIQUID = /milch|drink|saft|schorle|öl$|kefir/i;

/** "6 Stück", "750 g", "1,2 kg", "400 ml" */
export function shoppingAmount(item: Pick<ShoppingItem, 'grams' | 'ref' | 'name'>): string {
  if (item.grams === null) return '';
  const piece = item.ref?.startsWith('builtin:') ? PIECE[item.ref.slice(8)] : undefined;
  if (piece) {
    const n = Math.max(1, Math.ceil(item.grams / piece[0] - 0.05));
    return `${n} ${n === 1 ? piece[1] : piece[2]}`;
  }
  const [small, big] = LIQUID.test(item.name) ? ['ml', 'l'] : ['g', 'kg'];
  const g = Math.max(5, item.grams < 100 ? Math.ceil(item.grams / 5) * 5 : Math.ceil(item.grams / 10) * 10);
  return g >= 1000 ? `${formatNumberDE(g / 1000, 2)} ${big}` : `${formatNumberDE(g, 0)} ${small}`;
}

/** portion on the plate: "2 Stück" when it comes out even, else the weight */
export function portionAmount(food: Pick<FoodItem, 'ref' | 'name'>, grams: number): string {
  const piece = food.ref.startsWith('builtin:') ? PIECE[food.ref.slice(8)] : undefined;
  if (piece) {
    const halves = (grams / piece[0]) * 2;
    if (halves >= 1 && Math.abs(halves - Math.round(halves)) < 0.06) {
      const n = Math.round(halves) / 2;
      return `${n === 0.5 ? '½' : formatNumberDE(n)} ${n <= 1 ? piece[1] : piece[2]}`;
    }
  }
  return `${formatNumberDE(grams, 0)} ${LIQUID.test(food.name) ? 'ml' : 'g'}`;
}

export interface ShoppingInput {
  ref: string | null;
  name: string;
  brand?: string | null;
  category?: string;
  grams: number | null;
}

/** "(roh)", "(TK)" and similar notes do not belong on a shopping list */
const cleanName = (name: string) => name.replace(/\s*\((roh|gekocht|gegart|zubereitet|abgetropft|Dose, abgetropft|Durchschnitt)[^)]*\)/gi, '').trim();

/** adds foods to the list; the same food is summed up (a checked item is started again) */
export function mergeShopping(list: ShoppingItem[], add: ShoppingInput[], newId: () => string): ShoppingItem[] {
  const out = list.map((i) => ({ ...i }));
  for (const a of add) {
    const raw = a.ref ? RAW[a.ref] : undefined;
    const base: FoodItem | undefined = FOOD_MAP[raw ? raw[0] : (a.ref ?? '')];
    const ref = base?.ref ?? a.ref;
    const grams = a.grams === null ? null : a.grams * (raw ? raw[1] : 1);
    const name = base ? cleanName(base.name) : `${a.name.trim()}${a.brand ? ` (${a.brand})` : ''}`;
    if (!name) continue;
    const same = out.find((i) => (ref ? i.ref === ref : !i.ref && i.name.toLowerCase() === name.toLowerCase()));
    if (same) {
      same.grams = same.checked || same.grams === null ? grams : same.grams + (grams ?? 0);
      same.checked = false;
      continue;
    }
    const category = base?.category ?? a.category ?? '';
    const aisle = /\(TK\)/.test(base?.name ?? a.name) ? 'Tiefkühl' : (AISLE_OF[category] ?? 'Sonstiges');
    out.push({ id: newId(), name, grams, aisle, ref, checked: false });
  }
  return out;
}

/** groups for display: aisles in shop order, checked items last inside their aisle */
export function shoppingGroups(list: ShoppingItem[]): { aisle: string; items: ShoppingItem[] }[] {
  return AISLES.map((aisle) => ({
    aisle: aisle as string,
    items: list.filter((i) => (AISLES as readonly string[]).includes(i.aisle) ? i.aisle === aisle : aisle === 'Sonstiges').sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name, 'de')),
  })).filter((g) => g.items.length);
}

/** plain text for WhatsApp & co. (open items only) */
export function shoppingText(list: ShoppingItem[]): string {
  return shoppingGroups(list.filter((i) => !i.checked))
    .map((g) => `${g.aisle}\n${g.items.map((i) => `• ${[shoppingAmount(i), i.name].filter(Boolean).join(' ')}`).join('\n')}`)
    .join('\n\n');
}

/** meals out and drinks from the tap are nothing to buy */
const SKIP = new Set(['Gerichte']);
const SKIP_REF = new Set(['builtin:kaffee', 'builtin:latte', 'builtin:pommes']);

/**
 * What was eaten in the last 7 days as a shopping list for the next week.
 * Recipes are split into their ingredients with `expand`.
 */
export function weekFromMeals(meals: MealEntry[], today: ISODate, expand: (ref: string, grams: number) => ShoppingInput[] | null): ShoppingInput[] {
  const from = addDays(today, -7);
  const out: ShoppingInput[] = [];
  for (const m of meals) {
    if (m.deleted || m.date <= from || m.date > today || !(m.amount_g > 0)) continue;
    const parts = expand(m.food_ref, Number(m.amount_g));
    if (parts) {
      out.push(...parts);
      continue;
    }
    if (m.food_ref.startsWith('quick:') || m.source === 'ai' || SKIP_REF.has(m.food_ref)) continue;
    const food = FOOD_MAP[m.food_ref];
    if (food && SKIP.has(food.category ?? '')) continue;
    out.push({ ref: m.food_ref, name: m.name, brand: m.brand, category: food?.category, grams: Number(m.amount_g) });
  }
  return out;
}
