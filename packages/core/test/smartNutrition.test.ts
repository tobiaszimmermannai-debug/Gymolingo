import { describe, expect, it } from 'vitest';
import { FOOD_MAP, mealsLeftByHour, mergeShopping, nutrientsForAmount, shoppingAmount, shoppingGroups, shoppingText, suggestMeals, portionAmount, weekFromMeals, type FoodItem, type ShoppingItem } from '../src';
import { meal, profile, uid } from './fixtures';

const omni = profile();

describe('what can I still eat', () => {
  const open = { kcal: 700, protein_g: 55, carbs_g: 70, fat_g: 20 };

  it('fits calories and protein, best first', () => {
    const r = suggestMeals({ remaining: open, mealsLeft: 1, meal: 'dinner', profile: omni });
    expect(r).toHaveLength(5);
    for (const m of r) {
      expect(m.totals.kcal).toBeGreaterThan(500);
      expect(m.totals.kcal).toBeLessThan(760);
      expect(m.totals.protein_g).toBeGreaterThan(38);
    }
    expect(r.map((m) => m.cost)).toEqual([...r.map((m) => m.cost)].sort((a, b) => a - b));
  });

  it('small rest with much protein: lean suggestions', () => {
    const r = suggestMeals({ remaining: { kcal: 250, protein_g: 45, carbs_g: 10, fat_g: 3 }, mealsLeft: 1, meal: 'snack', profile: omni });
    expect(r[0].totals.protein_g).toBeGreaterThan(30);
    expect(r[0].totals.kcal).toBeLessThan(290);
  });

  it('splits the open amount over the meals still to come', () => {
    const r = suggestMeals({ remaining: { kcal: 1800, protein_g: 140, carbs_g: 180, fat_g: 55 }, mealsLeft: 3, meal: 'lunch', profile: omni });
    expect(r[0].totals.kcal).toBeLessThan(700);
    expect([mealsLeftByHour(8), mealsLeftByHour(12), mealsLeftByHour(15), mealsLeftByHour(20)]).toEqual([4, 3, 2, 1]);
  });

  it('nothing left, nothing suggested', () => {
    expect(suggestMeals({ remaining: { kcal: 40, protein_g: 10, carbs_g: 0, fat_g: 0 }, mealsLeft: 1, meal: 'dinner', profile: omni })).toEqual([]);
    expect(suggestMeals({ remaining: { kcal: -300, protein_g: 10, carbs_g: 0, fat_g: 0 }, mealsLeft: 1, meal: 'dinner', profile: omni })).toEqual([]);
  });

  it('diet and allergies are respected, every diet gets ideas for every meal', () => {
    for (const diet_type of ['omnivore', 'pescetarian', 'vegetarian', 'vegan'] as const)
      for (const m of ['breakfast', 'lunch', 'dinner', 'snack'] as const) {
        const r = suggestMeals({ remaining: open, mealsLeft: 1, meal: m, profile: { diet_type, allergies: [], intolerances: [] } });
        expect(r.length, `${diet_type} ${m}`).toBeGreaterThan(0);
        if (diet_type === 'vegan') for (const s of r) for (const i of s.items) expect(i.food.tags, i.food.name).toContain('vegan');
        if (diet_type === 'vegetarian') for (const s of r) for (const i of s.items) expect(i.food.tags?.some((t) => t === 'meat' || t === 'fish')).toBe(false);
      }
    const ids = (diet_type: 'omnivore' | 'vegan') => suggestMeals({ remaining: open, mealsLeft: 1, meal: 'snack', profile: { diet_type, allergies: [], intolerances: [] }, limit: 50 }).map((x) => x.id);
    expect(ids('omnivore')).toContain('shake');
    expect(ids('omnivore')).not.toContain('shake-vegan');
    expect(ids('vegan')).toContain('shake-vegan');
    const noMilk = suggestMeals({ remaining: open, mealsLeft: 1, meal: 'breakfast', profile: { diet_type: 'omnivore', allergies: [], intolerances: ['lactose'] } });
    for (const s of noMilk) for (const i of s.items) expect(i.food.tags).not.toContain('milk');
  });

  it('own recipes come with a portion', () => {
    const chili: FoodItem = { ...FOOD_MAP['builtin:chili-con-carne'], ref: 'recipe:1', name: 'Mein Chili', kcal_100: 120, protein_100: 10, carbs_100: 11, fat_100: 3.5, servings: [{ label: '1 Portion', grams: 400 }] };
    const r = suggestMeals({ remaining: open, mealsLeft: 1, meal: 'dinner', profile: omni, own: [chili] });
    const own = r.find((x) => x.source === 'own')!;
    expect(own.items[0].grams).toBe(600);
    expect(own.totals.kcal).toBeCloseTo(nutrientsForAmount(chili, 600).kcal, 0);
  });
});

describe('shopping list', () => {
  const f = (slug: string, grams: number) => ({ ref: `builtin:${slug}`, name: FOOD_MAP[`builtin:${slug}`].name, grams });

  it('merges the same food, cooked and raw together', () => {
    let l: ShoppingItem[] = mergeShopping([], [f('reis', 150), f('ei', 110), f('reis-gekocht', 200)], uid);
    l = mergeShopping(l, [f('ei', 220)], uid);
    expect(l).toHaveLength(2);
    expect(l.find((i) => i.ref === 'builtin:reis')).toMatchObject({ name: 'Reis', aisle: 'Vorrat', grams: 224 });
    expect(shoppingAmount(l.find((i) => i.ref === 'builtin:ei')!)).toBe('6 Stück');
  });

  it('a checked item starts again', () => {
    const l = mergeShopping([], [f('magerquark', 500)], uid).map((i) => ({ ...i, checked: true }));
    expect(mergeShopping(l, [f('magerquark', 250)], uid)[0]).toMatchObject({ grams: 250, checked: false });
  });

  it('own entries without an amount', () => {
    let l = mergeShopping([], [{ ref: null, name: 'Spülmittel', grams: null }], uid);
    l = mergeShopping(l, [{ ref: null, name: 'spülmittel', grams: null }], uid);
    expect(l).toHaveLength(1);
    expect(l[0].aisle).toBe('Sonstiges');
    expect(shoppingAmount(l[0])).toBe('');
  });

  it('amounts and groups read like a list', () => {
    expect(shoppingAmount({ ref: 'builtin:haehnchenbrust', name: 'Hähnchenbrust', grams: 1213 })).toBe('1,22 kg');
    expect(shoppingAmount({ ref: 'builtin:milch-15', name: 'Milch 1,5 %', grams: 412 })).toBe('420 ml');
    expect(shoppingAmount({ ref: 'builtin:zwiebel', name: 'Zwiebel', grams: 35 })).toBe('1 Stück');
    const l = mergeShopping([], [f('reis', 500), f('brokkoli', 400), f('beeren-tk', 300), f('haehnchenbrust', 600)], uid);
    expect(shoppingGroups(l).map((g) => g.aisle)).toEqual(['Obst & Gemüse', 'Fleisch & Fisch', 'Vorrat', 'Tiefkühl']);
    const text = shoppingText(l.map((i) => (i.ref === 'builtin:reis' ? { ...i, checked: true } : i)));
    expect(text).toContain('Obst & Gemüse\n• 400 g Brokkoli');
    expect(text).not.toContain('Reis');
  });

  it('portions on the plate', () => {
    const p = (slug: string, g: number) => portionAmount(FOOD_MAP[`builtin:${slug}`], g);
    expect([p('ei', 165), p('avocado', 70), p('gurke', 100), p('milch-15', 200), p('reis', 75)]).toEqual(['3 Stück', '½ Stück', '100 g', '200 ml', '75 g']);
  });

  it('last week as a list, recipes split into ingredients', () => {
    const food = (date: string, slug: string, amount_g: number) => meal(date, 100, 10, { food_ref: `builtin:${slug}`, name: slug, amount_g, source: 'builtin' });
    const r = weekFromMeals(
      [food('2026-12-20', 'skyr', 300), food('2026-12-10', 'skyr', 300), food('2026-12-21', 'doener', 400), food('2026-12-21', 'kaffee', 200), meal('2026-12-22', 500, 30, { food_ref: 'recipe:1', name: 'Chili', amount_g: 400 }), meal('2026-12-22', 500, 30, { food_ref: 'quick:1', name: 'Kantine', amount_g: 100 })],
      '2026-12-22',
      (ref) => (ref === 'recipe:1' ? [f('kidneybohnen', 125)] : null),
    );
    expect(r.map((x) => x.ref)).toEqual(['builtin:skyr', 'builtin:kidneybohnen']);
  });
});
