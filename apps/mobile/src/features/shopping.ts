/** Shopping list of this device: filled from recipes, meal ideas, last week or by hand. */
import { FOOD_MAP, mergeShopping, recipeNutrients, todayISO, weekFromMeals, type ShoppingInput, type ShoppingItem } from '@gymolingo/core';
import { setPrefs, useDB, uuid } from '@/data/store';

const EMPTY: ShoppingItem[] = [];
const current = () => useDB.getState().prefs.shopping ?? EMPTY;
const save = (shopping: ShoppingItem[]) => setPrefs({ shopping });

export const useShopping = () => useDB((s) => s.prefs.shopping) ?? EMPTY;

export function addToShopping(items: ShoppingInput[]) {
  save(mergeShopping(current(), items, uuid));
}

/** ingredients of a recipe; factor 1 = the whole recipe */
export function recipeIngredients(recipeId: string, factor: number): ShoppingInput[] {
  return Object.values(useDB.getState().tables.recipe_items)
    .filter((i) => !i.deleted && i.recipe_id === recipeId)
    .map((i) => ({ ref: i.food_ref, name: i.name, category: FOOD_MAP[i.food_ref]?.category, grams: Number(i.amount_g) * factor }));
}

/** everything eaten in the last 7 days; returns how many foods were added */
export function addLastWeek(): number {
  const { meal_entries, recipe_items } = useDB.getState().tables;
  const found = weekFromMeals(Object.values(meal_entries), todayISO(), (ref, grams) => {
    if (!ref.startsWith('recipe:')) return null;
    const id = ref.slice(7);
    const mine = Object.values(recipe_items).filter((i) => !i.deleted && i.recipe_id === id);
    if (!mine.length) return null;
    const total = recipeNutrients(mine.map((i) => ({ ...i, amount_g: Number(i.amount_g) }))).totalGrams;
    return total > 0 ? recipeIngredients(id, grams / total) : null;
  });
  addToShopping(found);
  return new Set(found.map((f) => f.ref)).size;
}

export const toggleShopping = (id: string) => save(current().map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
export const removeShopping = (id: string) => save(current().filter((i) => i.id !== id));
export const clearChecked = () => save(current().filter((i) => !i.checked));
export const clearShopping = () => save([]);
