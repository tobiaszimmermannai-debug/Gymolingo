/** Fridge photo on this device: recognised foods, dishes and the pantry survive a restart, photos do not. */
import { addDays, FOOD_MAP, PANTRY_DEFAULT, takeFromStock, todayISO, withPantry, type FoodItem, type FridgeDish, type FridgeResult, type MealSuggestion, type StockItem } from '@gymolingo/core';
import { setPrefs, useDB } from '@/data/store';
import { suggestFridge } from '@/lib/ai';

export interface FridgeState {
  /** local day of the photo */
  day: string;
  stock: StockItem[];
  dishes: FridgeDish[];
}

/** after this many days the food is probably eaten or bad */
const KEEP_DAYS = 3;
const current = () => {
  const f = useDB.getState().prefs.fridge;
  return f && f.day >= addDays(todayISO(), -KEEP_DAYS) ? f : null;
};

export function useFridge() {
  const saved = useDB((s) => s.prefs.fridge);
  const pantry = useDB((s) => s.prefs.pantry) ?? PANTRY_DEFAULT;
  return { fridge: saved ? current() : null, pantry };
}

const patch = (p: Partial<FridgeState>) => {
  const f = current();
  if (f) setPrefs({ fridge: { ...f, ...p } });
};

export const setPantry = (pantry: string[]) => setPrefs({ pantry });
export const removeFromFridge = (ref: string) => patch({ stock: (current()?.stock ?? []).filter((s) => s.food.ref !== ref) });
export function addToFridge(food: FoodItem) {
  const stock = current()?.stock ?? [];
  if (!stock.some((s) => s.food.ref === food.ref)) patch({ stock: [{ food, grams: null }, ...stock] });
}

export const cooked = (s: MealSuggestion) => patch({ stock: takeFromStock(current()?.stock ?? [], s.items) });

type Ask = Pick<Parameters<typeof suggestFridge>[0], 'meal' | 'target' | 'profile'>;
const pantryFoods = () => (useDB.getState().prefs.pantry ?? PANTRY_DEFAULT).map((s) => FOOD_MAP[`builtin:${s}`]).filter(Boolean);

/** Photos → foods and dishes. Returns false (and keeps the old result) when nothing was recognised. */
export async function scanFridge(images: { data: string; mediaType: string }[], ask: Ask): Promise<FridgeResult & { ok: boolean }> {
  const r = await suggestFridge({ ...ask, images, stock: [], pantry: pantryFoods() });
  if (r.stock.length) setPrefs({ fridge: { day: todayISO(), stock: r.stock, dishes: r.dishes } });
  return { ...r, ok: r.stock.length > 0 };
}

/** Other dishes for the current foods; new ones first, the old ones stay available. */
export async function moreDishes(ask: Ask): Promise<number> {
  const f = current();
  if (!f) return 0;
  const r = await suggestFridge({ ...ask, images: [], stock: f.stock, pantry: pantryFoods(), avoid: f.dishes.map((d) => d.name) });
  const fresh = r.dishes.filter((d) => !f.dishes.some((x) => x.id === d.id));
  patch({ dishes: [...fresh, ...f.dishes].slice(0, 24) });
  return fresh.length;
}

export const fridgeStock = (f: FridgeState, pantry: string[]) => withPantry(f.stock, pantry);
