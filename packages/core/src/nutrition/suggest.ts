/**
 * "Was esse ich noch?": simple meals from the food database, portioned so that
 * they fit the calories and macros that are still open today. Works offline.
 */
import type { AthleteProfile, FoodItem, MealType } from '../types';
import { nutrientsForAmount, sumTotals, type MacroTotals } from './calc';
import { FOOD_MAP, foodWarnings } from './foods';
import type { FridgeDish, StockItem } from './fridge';
import { pieceGrams } from './shopping';

/** [slug, default g, min g, max g, step g] */
type IdeaItem = [slug: string, grams: number, min: number, max: number, step: number];
interface Idea {
  id: string;
  name: string;
  meals: MealType[];
  items: IdeaItem[];
  /** plant version of another idea: only offered when that one does not fit the diet */
  insteadOf?: string;
}

const B: MealType = 'breakfast';
const L: MealType = 'lunch';
const D: MealType = 'dinner';
const S: MealType = 'snack';

const IDEAS: Idea[] = [
  { id: 'quark-beeren', name: 'Magerquark mit Beeren', meals: [B, S], items: [['magerquark', 250, 125, 500, 125], ['beeren-tk', 100, 50, 200, 50], ['honig', 0, 0, 20, 10]] },
  { id: 'skyr-hafer', name: 'Skyr mit Haferflocken und Banane', meals: [B, S], items: [['skyr', 300, 150, 450, 50], ['haferflocken', 50, 0, 100, 10], ['banane', 120, 0, 120, 120]] },
  { id: 'porridge', name: 'Protein-Porridge', meals: [B], items: [['haferflocken', 60, 30, 120, 10], ['milch-15', 200, 100, 300, 50], ['whey', 30, 15, 60, 15], ['heidelbeeren', 125, 0, 125, 125]] },
  { id: 'porridge-vegan', insteadOf: 'porridge', name: 'Veganes Protein-Porridge', meals: [B], items: [['haferflocken', 60, 30, 120, 10], ['sojadrink', 200, 100, 300, 50], ['protein-vegan', 30, 15, 60, 15], ['beeren-tk', 100, 0, 200, 50]] },
  { id: 'ruehrei-brot', name: 'Rührei mit Brot und Tomate', meals: [B, D], items: [['ei', 165, 110, 275, 55], ['vollkornbrot', 100, 0, 150, 50], ['tomate', 160, 80, 160, 80]] },
  { id: 'eiklar-hafer', name: 'Haferflocken-Pfannkuchen mit Eiklar', meals: [B, S], items: [['haferflocken', 60, 30, 120, 10], ['eiklar', 165, 99, 330, 33], ['banane', 120, 0, 120, 120]] },
  { id: 'huettenkaese-brot', name: 'Hüttenkäse-Brot mit Gurke', meals: [B, D, S], items: [['huettenkaese', 200, 100, 400, 100], ['vollkornbrot', 100, 0, 200, 50], ['gurke', 100, 100, 200, 100]] },
  { id: 'avocado-ei', name: 'Avocadobrot mit Ei', meals: [B, L], items: [['vollkornbrot', 100, 50, 150, 50], ['avocado', 70, 35, 140, 35], ['ei', 110, 55, 220, 55]] },
  { id: 'haehnchen-reis', name: 'Hähnchen mit Reis und Brokkoli', meals: [L, D], items: [['haehnchenbrust', 200, 100, 350, 25], ['reis', 75, 0, 150, 25], ['brokkoli', 200, 200, 300, 100], ['olivenoel', 10, 0, 20, 5]] },
  { id: 'pute-suesskartoffel', name: 'Pute mit Süßkartoffel und Paprika', meals: [L, D], items: [['putenbrust', 200, 100, 350, 25], ['suesskartoffel', 250, 0, 500, 50], ['paprika', 150, 150, 150, 50], ['olivenoel', 10, 0, 20, 5]] },
  { id: 'lachs-kartoffeln', name: 'Lachs mit Kartoffeln und Spinat', meals: [L, D], items: [['lachs', 125, 125, 250, 25], ['kartoffeln', 250, 0, 500, 50], ['spinat', 150, 150, 300, 50]] },
  { id: 'kabeljau', name: 'Kabeljau mit Kartoffeln und Gemüse', meals: [L, D], items: [['kabeljau', 200, 150, 350, 25], ['kartoffeln', 250, 0, 500, 50], ['gemuesemischung', 200, 200, 300, 100], ['olivenoel', 5, 0, 15, 5]] },
  { id: 'bolognese', name: 'Nudeln mit magerem Hack und Tomaten', meals: [L, D], items: [['nudeln', 80, 30, 150, 10], ['rinderhack-mager', 150, 100, 300, 25], ['tomate', 160, 160, 240, 80], ['zwiebel', 35, 35, 70, 35]] },
  { id: 'thunfisch-wrap', name: 'Thunfisch-Wraps', meals: [L, D], items: [['wrap', 124, 62, 186, 62], ['thunfisch-dose', 150, 75, 300, 75], ['salat', 80, 40, 80, 40], ['frischkaese-light', 40, 0, 60, 20]] },
  { id: 'steak', name: 'Hüftsteak mit Kartoffeln und Salat', meals: [L, D], items: [['rindersteak', 200, 150, 300, 25], ['kartoffeln', 250, 0, 500, 50], ['salat', 80, 80, 160, 80], ['olivenoel', 10, 0, 20, 5]] },
  { id: 'garnelen', name: 'Garnelen mit Reis und Zucchini', meals: [L, D], items: [['garnelen', 200, 150, 350, 25], ['reis', 75, 0, 150, 25], ['zucchini', 250, 125, 250, 125], ['olivenoel', 10, 0, 20, 5]] },
  { id: 'chili', name: 'Chili mit magerem Hack und Bohnen', meals: [L, D], items: [['rinderhack-mager', 125, 100, 250, 25], ['kidneybohnen', 125, 125, 250, 125], ['mais', 70, 0, 140, 70], ['tomate', 160, 160, 240, 80], ['reis', 0, 0, 100, 25]] },
  { id: 'tofu-reis', name: 'Tofu-Pfanne mit Reis und Gemüse', meals: [L, D], items: [['tofu', 200, 100, 400, 50], ['reis', 75, 0, 150, 25], ['gemuesemischung', 200, 200, 300, 100], ['rapsoel', 5, 0, 15, 5]] },
  { id: 'seitan-nudeln', name: 'Seitan mit Nudeln und Paprika', meals: [L, D], items: [['seitan', 150, 100, 300, 25], ['nudeln', 80, 0, 150, 10], ['paprika', 150, 150, 300, 150], ['olivenoel', 5, 0, 15, 5]] },
  { id: 'linsen', name: 'Linsen-Bowl mit Spinat und Reis', meals: [L, D], items: [['linsen-rot', 80, 50, 150, 10], ['reis', 50, 0, 100, 25], ['spinat', 150, 150, 300, 50], ['tomate', 80, 80, 160, 80]] },
  { id: 'quinoa-feta', name: 'Quinoa-Salat mit Feta und Kichererbsen', meals: [L, D], items: [['quinoa', 60, 30, 120, 10], ['feta', 50, 50, 150, 50], ['kichererbsen', 120, 0, 240, 60], ['gurke', 100, 100, 200, 100], ['tomate', 80, 80, 160, 80]] },
  { id: 'kartoffel-quark', name: 'Kartoffeln mit Kräuterquark', meals: [L, D], items: [['kartoffeln', 300, 150, 600, 50], ['magerquark', 250, 125, 500, 125], ['gurke', 100, 100, 200, 100]] },
  { id: 'omelett', name: 'Omelett mit Feta und Spinat', meals: [B, L, D], items: [['ei', 165, 110, 330, 55], ['feta', 50, 0, 100, 25], ['spinat', 150, 150, 300, 50]] },
  { id: 'harzer', name: 'Harzer Käse mit Brot und Gurke', meals: [D, S], items: [['harzer', 100, 50, 200, 50], ['vollkornbrot', 100, 0, 150, 50], ['gurke', 100, 100, 200, 100]] },
  { id: 'tofu-brot', name: 'Räuchertofu-Brot mit Hummus', meals: [B, D, S], items: [['vollkornbrot', 100, 50, 200, 50], ['tofu-raeuchertofu', 90, 45, 175, 45], ['hummus', 20, 0, 60, 20], ['paprika', 150, 0, 150, 150]] },
  { id: 'shake', name: 'Protein-Shake', meals: [S, B], items: [['whey', 30, 15, 60, 15], ['milch-15', 200, 0, 400, 100], ['banane', 0, 0, 120, 120]] },
  { id: 'shake-vegan', insteadOf: 'shake', name: 'Veganer Protein-Shake', meals: [S, B], items: [['protein-vegan', 30, 15, 60, 15], ['sojadrink', 200, 0, 400, 100], ['banane', 0, 0, 120, 120]] },
  { id: 'reiswaffeln', name: 'Reiswaffeln mit Hähnchenaufschnitt', meals: [S], items: [['reiswaffeln', 24, 8, 64, 8], ['haehnchenaufschnitt', 60, 30, 150, 15], ['frischkaese-light', 20, 0, 60, 20]] },
  { id: 'joghurt-nuesse', name: 'Griechischer Joghurt mit Mandeln', meals: [B, S], items: [['griech-joghurt', 150, 100, 300, 50], ['mandeln', 15, 0, 45, 15], ['heidelbeeren', 125, 0, 125, 125]] },
  { id: 'apfel-erdnuss', name: 'Apfel mit Erdnussbutter', meals: [S], items: [['apfel', 150, 150, 150, 150], ['erdnussbutter', 15, 15, 45, 15]] },
  { id: 'edamame', name: 'Edamame', meals: [S], items: [['edamame', 150, 100, 300, 50]] },
  { id: 'pudding', name: 'Proteinpudding mit Obst', meals: [S], items: [['protein-pudding', 200, 200, 400, 200], ['erdbeeren', 200, 0, 200, 100]] },
];

export interface MealSuggestion {
  id: string;
  name: string;
  source: 'idea' | 'own' | 'fridge';
  items: { food: FoodItem; grams: number }[];
  totals: MacroTotals;
  /** short preparation (dishes from the fridge photo) */
  steps?: string;
  /** 0 = perfect fit, larger = worse */
  cost: number;
}

export interface SuggestInput {
  /** what is still open today (negative = already over) */
  remaining: { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
  /** meals still planned today (the open amount is split) */
  mealsLeft: number;
  meal: MealType;
  profile: Pick<AthleteProfile, 'diet_type' | 'allergies' | 'intolerances'>;
  /** own recipes and foods with a serving size */
  own?: FoodItem[];
  limit?: number;
}

/** below this the day is as good as full */
export const MIN_OPEN_KCAL = 80;

interface Target {
  kcal: number;
  p: number;
  c: number;
  f: number;
}

function costOf(t: MacroTotals, g: Target): number {
  const over = Math.max(0, t.kcal - g.kcal * 1.05) / g.kcal;
  return (
    Math.abs(t.kcal - g.kcal) / g.kcal +
    2 * over +
    (1.3 * Math.max(0, g.p - t.protein_g)) / Math.max(20, g.p) +
    (0.25 * Math.max(0, t.protein_g - g.p * 1.4)) / Math.max(20, g.p) +
    (0.35 * Math.abs(t.carbs_g - g.c)) / Math.max(40, g.c) +
    (0.45 * Math.abs(t.fat_g - g.f)) / Math.max(20, g.f)
  );
}

const range = (min: number, max: number, step: number) => {
  const out: number[] = [];
  for (let v = min; v <= max + 1e-6; v += step) out.push(v);
  return out;
};

/** portions by coordinate descent: change one ingredient at a time while the fit improves */
function portion(parts: { food: FoodItem; start: number; options: number[] }[], g: Target) {
  const grams = parts.map((p) => p.start);
  const totals = (x: number[]) => sumTotals(parts.map((p, i) => nutrientsForAmount(p.food, x[i])));
  let cost = costOf(totals(grams), g);
  for (let round = 0; round < 6; round++) {
    let better = false;
    parts.forEach((p, i) => {
      for (const o of p.options) {
        if (o === grams[i]) continue;
        const next = [...grams];
        next[i] = o;
        const c = costOf(totals(next), g);
        if (c < cost - 1e-6) {
          cost = c;
          grams[i] = o;
          better = true;
        }
      }
    });
    if (!better) break;
  }
  return { grams, cost, totals: totals(grams) };
}

/** open amount of one meal */
function targetOf(remaining: SuggestInput['remaining'], mealsLeft: number): Target {
  const n = Math.max(1, mealsLeft);
  return {
    kcal: remaining.kcal / n,
    p: Math.max(0, remaining.protein_g / n),
    c: Math.max(0, remaining.carbs_g / n),
    f: Math.max(0, remaining.fat_g / n),
  };
}

export function suggestMeals({ remaining, mealsLeft, meal, profile, own = [], limit = 5 }: SuggestInput): MealSuggestion[] {
  if (remaining.kcal < MIN_OPEN_KCAL) return [];
  const g = targetOf(remaining, mealsLeft);
  const allowed = (f: FoodItem) => foodWarnings(f, profile).length === 0;
  const out: MealSuggestion[] = [];

  for (const idea of IDEAS) {
    if (!idea.meals.includes(meal) || out.some((o) => o.id === idea.insteadOf)) continue;
    const parts = idea.items.map(([slug, start, min, max, step]) => ({ food: FOOD_MAP[`builtin:${slug}`], start, options: range(min, max, step) }));
    if (parts.some((p) => !p.food || !allowed(p.food))) continue;
    const r = portion(parts, g);
    out.push({ id: idea.id, name: idea.name, source: 'idea', items: parts.map((p, i) => ({ food: p.food, grams: r.grams[i] })).filter((x) => x.grams > 0), totals: r.totals, cost: r.cost });
  }
  for (const f of own) {
    const s = f.servings[0];
    if (!s || !(s.grams > 0) || !(f.kcal_100 > 0) || !allowed(f)) continue;
    const r = portion([{ food: f, start: s.grams, options: [0.5, 1, 1.5, 2].map((k) => Math.round(s.grams * k)) }], g);
    // own recipes are what the user really cooks: a small head start
    out.push({ id: f.ref, name: f.name, source: 'own', items: [{ food: f, grams: r.grams[0] }], totals: r.totals, cost: r.cost - 0.1 });
  }
  return out.sort((a, b) => a.cost - b.cost).slice(0, limit);
}

/** sensible amounts around the suggested one: whole pieces, small steps for oil, never more than there is */
function dishAmounts(food: FoodItem, suggested: number, have: number | null): { start: number; options: number[] } {
  const piece = pieceGrams(food.ref);
  const step = piece ? (piece >= 140 ? piece / 2 : piece) : suggested < 30 ? 5 : suggested < 100 ? 10 : suggested < 300 ? 25 : 50;
  // vegetables hardly change the calories: the amount stays close to the recipe
  const [lo, hi] = food.kcal_100 < 45 ? [1, 1.5] : [0.5, 2];
  const max = Math.min(have ?? Infinity, Math.max(step, suggested * hi));
  const all = range(step, Math.max(step, max), step).filter((g) => g >= suggested * lo - step / 2 && g <= max);
  // less there than the recipe needs: use up what is left
  const options = all.length ? all : [Math.min(have ?? step, Math.max(step, suggested))];
  return { start: options.reduce((a, b) => (Math.abs(b - suggested) < Math.abs(a - suggested) ? b : a)), options };
}

/**
 * Meals only from what is there: dishes from the fridge photo plus our own ideas whose
 * ingredients are all in stock, portioned for the calories and protein still open.
 */
export function suggestFromStock({ stock, dishes, remaining, mealsLeft, meal, profile, limit = 5 }: Omit<SuggestInput, 'own'> & { stock: StockItem[]; dishes: FridgeDish[] }): MealSuggestion[] {
  if (remaining.kcal < MIN_OPEN_KCAL) return [];
  const g = targetOf(remaining, mealsLeft);
  const have = new Map(stock.map((s) => [s.food.ref, s]));
  const ok = (ref: string) => have.has(ref) && foodWarnings(have.get(ref)!.food, profile).length === 0;
  const out: MealSuggestion[] = [];
  const add = (base: Pick<MealSuggestion, 'id' | 'name' | 'source' | 'steps'>, parts: { food: FoodItem; start: number; options: number[] }[]) => {
    const r = portion(parts, g);
    out.push({ ...base, items: parts.map((p, i) => ({ food: p.food, grams: r.grams[i] })).filter((x) => x.grams > 0), totals: r.totals, cost: r.cost });
  };

  for (const d of dishes) {
    if (!d.meals.includes(meal) || !d.items.every((i) => ok(i.ref))) continue;
    add(
      { id: d.id, name: d.name, source: 'fridge', steps: d.steps || undefined },
      d.items.map((i) => {
        const s = have.get(i.ref)!;
        return { food: s.food, ...dishAmounts(s.food, i.grams, s.grams) };
      }),
    );
  }
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  const taken = out.map((o) => o.items.map((i) => i.food.ref));
  for (const idea of IDEAS) {
    if (!idea.meals.includes(meal)) continue;
    // amount 0 by default = optional
    const items = idea.items.map(([slug, ...x]) => ({ ref: `builtin:${slug}`, x })).filter((i) => ok(i.ref) || i.x[0] > 0);
    if (!items.every((i) => ok(i.ref)) || taken.some((t) => same(t, items.map((i) => i.ref)))) continue;
    const parts = items.map(({ ref, x: [start, min, max, step] }) => {
      const s = have.get(ref)!;
      const options = range(min, max, step).filter((v) => s.grams === null || v <= s.grams);
      return { food: s.food, start: Math.min(start, options[options.length - 1] ?? 0), options };
    });
    if (parts.some((p) => !p.options.length)) continue;
    add({ id: idea.id, name: idea.name, source: 'idea' }, parts);
  }
  return out.sort((a, b) => a.cost - b.cost).slice(0, limit);
}

/** meals that are probably still to come, by time of day */
export function mealsLeftByHour(hour: number): number {
  return hour < 10 ? 4 : hour < 13 ? 3 : hour < 17 ? 2 : 1;
}
