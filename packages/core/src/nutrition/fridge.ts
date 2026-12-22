/**
 * "Kühlschrank-Foto": the AI names the foods on the photos and thinks of dishes.
 * Everything with numbers stays here: nutrients come from the food database
 * (or are checked estimates), a dish only counts when all its foods are there.
 */
import type { FoodItem, MealType } from '../types';
import { normalize } from '../training/exercises';
import { ALLERGEN_LABELS_DE, FOOD_MAP, FOODS } from './foods';

export interface StockItem {
  food: FoodItem;
  /** estimated amount on the photo; null = enough (pantry, added by hand) */
  grams: number | null;
}

export interface FridgeDish {
  id: string;
  name: string;
  meals: MealType[];
  items: { ref: string; grams: number }[];
  /** short preparation */
  steps: string;
}

export interface FridgeResult {
  stock: StockItem[];
  dishes: FridgeDish[];
  note: string;
}

/** things people always have but that are rarely on a fridge photo */
export const PANTRY_CHOICES: { value: string; label: string }[] = Object.entries({
  olivenoel: 'Olivenöl',
  rapsoel: 'Rapsöl',
  reis: 'Reis',
  nudeln: 'Nudeln',
  kartoffeln: 'Kartoffeln',
  haferflocken: 'Haferflocken',
  vollkornbrot: 'Vollkornbrot',
  ei: 'Eier',
  zwiebel: 'Zwiebeln',
  'linsen-rot': 'Rote Linsen',
  kichererbsen: 'Kichererbsen',
  kidneybohnen: 'Kidneybohnen',
  'thunfisch-dose': 'Thunfisch',
  gemuesemischung: 'TK-Gemüse',
  'beeren-tk': 'TK-Beeren',
  honig: 'Honig',
  whey: 'Whey',
  'protein-vegan': 'Veganes Protein',
}).map(([value, label]) => ({ value, label }));
export const PANTRY_DEFAULT = ['olivenoel', 'reis', 'nudeln'];

/** foods, pantry and both without doubles (the pantry has no upper limit) */
export function withPantry(stock: StockItem[], pantry: string[]): StockItem[] {
  const always = pantry.map((s) => FOOD_MAP[`builtin:${s}`]).filter((f): f is FoodItem => !!f);
  const refs = new Set(always.map((f) => f.ref));
  return [...stock.filter((s) => !refs.has(s.food.ref)), ...always.map((food) => ({ food, grams: null }))];
}

/** what is left after cooking; foods without a known amount stay */
export function takeFromStock(stock: StockItem[], used: { food: Pick<FoodItem, 'ref'>; grams: number }[]): StockItem[] {
  return stock.flatMap((s) => {
    const g = used.filter((u) => u.food.ref === s.food.ref).reduce((n, u) => n + u.grams, 0);
    if (!g || s.grams === null) return [s];
    const left = s.grams - g;
    // the amount was only estimated: a small rest is no rest
    return left > s.grams * 0.1 ? [{ ...s, grams: Math.round(left) }] : [];
  });
}

const keyOf = (name: string) => normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/** short name of a food in the AI conversation */
export const stockKey = (f: Pick<FoodItem, 'ref' | 'name'>) => (f.ref.startsWith('builtin:') ? f.ref.slice(8) : keyOf(f.name));

const BY_NAME = new Map(FOODS.map((f) => [keyOf(f.name.replace(/\s*\([^)]*\)/g, '')), f]));

const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : null);
const str = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** a food that is not in the database: estimated nutrients, checked against each other */
function estimatedFood(name: string, o: Record<string, unknown>): FoodItem | null {
  const p = num(o.protein_100, 100);
  const c = num(o.carbs_100, 100);
  const f = num(o.fat_100, 100);
  let kcal = num(o.kcal_100, 900);
  if (kcal === null || p === null || c === null || f === null || p + c + f > 105) return null;
  const calc = 4 * p + 4 * c + 9 * f;
  if (Math.abs(calc - kcal) > Math.max(40, calc * 0.35)) kcal = calc;
  // unknown = treated like meat, so a vegetarian never gets a wrong suggestion
  const diet = ['vegan', 'vegetarian', 'fish'].includes(String(o.diet)) ? String(o.diet) : 'meat';
  const allergens = Array.isArray(o.allergens) ? o.allergens.map(String).filter((a) => a in ALLERGEN_LABELS_DE) : [];
  return {
    ref: `ai:${keyOf(name)}`,
    name,
    brand: null,
    barcode: null,
    category: 'KI-Schätzung',
    kcal_100: Math.round(kcal),
    protein_100: p,
    carbs_100: c,
    fat_100: f,
    fiber_100: null,
    sugar_100: null,
    salt_100: null,
    servings: [],
    source: 'ai',
    is_estimate: true,
    tags: [diet, ...new Set(allergens)],
  };
}

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

/** AI answer → clean stock and dishes; `known` are foods that were already recognised earlier. */
export function sanitizeFridge(raw: { foods?: unknown; dishes?: unknown; note?: unknown }, known: FoodItem[] = []): FridgeResult {
  const refs = new Map<string, string>(known.map((f) => [stockKey(f), f.ref]));
  const stock: StockItem[] = [];
  for (const o of (Array.isArray(raw.foods) ? raw.foods : []).slice(0, 60) as Record<string, unknown>[]) {
    const name = str(o?.name, 80);
    const key = str(o?.key, 80);
    if (!name && !key) continue;
    const food = FOOD_MAP[`builtin:${key}`] ?? BY_NAME.get(keyOf(name)) ?? (keyOf(name) ? estimatedFood(name, o) : null);
    if (!food) continue;
    if (key) refs.set(key, food.ref);
    const g = num(o.grams, 10000);
    const grams = g ? Math.round(g) : null;
    const same = stock.find((s) => s.food.ref === food.ref);
    if (same) same.grams = same.grams === null || grams === null ? null : same.grams + grams;
    else stock.push({ food, grams });
  }

  const dishes: FridgeDish[] = [];
  for (const d of (Array.isArray(raw.dishes) ? raw.dishes : []).slice(0, 12) as Record<string, unknown>[]) {
    const name = str(d?.name, 80);
    const parts = Array.isArray(d?.ingredients) ? (d.ingredients as Record<string, unknown>[]) : [];
    const items = new Map<string, number>();
    let complete = parts.length > 0;
    for (const i of parts) {
      const key = str(i?.key, 80);
      const ref = refs.get(key) ?? FOOD_MAP[`builtin:${key}`]?.ref;
      const grams = num(i?.grams, 2000);
      // an unknown food would make the calories wrong → drop the dish
      if (!ref || !grams) complete = false;
      else items.set(ref, (items.get(ref) ?? 0) + grams);
    }
    const id = keyOf(name);
    if (!complete || !id || dishes.some((x) => x.id === id)) continue;
    const meals = (Array.isArray(d.meals) ? d.meals : []).filter((m): m is MealType => MEALS.includes(m as MealType));
    dishes.push({ id, name, meals: meals.length ? meals : ['lunch', 'dinner'], items: [...items].map(([ref, grams]) => ({ ref, grams })), steps: str(d.steps, 400) });
  }
  return { stock, dishes, note: str(raw.note, 300) };
}
