import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FOOD_MAP, MEAL_LABELS_DE, mealsLeftByHour, MIN_OPEN_KCAL, suggestMeals, type MealSuggestion, type MealType } from '@gymolingo/core';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Segmented } from '@/ui/Chip';
import { List, ListRow } from '@/ui/List';
import { useRows } from '@/data/hooks';
import { recipeToItem } from '@/features/foods';
import { DayFull, IdeaCard, logSuggestion, MEAL_OPTIONS, MealsLeft, openLabel, useOpenToday } from '@/features/MealIdeas';
import { addToShopping, recipeIngredients } from '@/features/shopping';
import { aiAvailability } from '@/lib/ai';
import { haptic } from '@/lib/haptics';

/** "Was esse ich noch?": meals that fit the calories and protein that are still open today. */
export default function MealIdeas() {
  const params = useLocalSearchParams<{ meal?: MealType }>();
  const { date, profile, rem } = useOpenToday();
  const recipes = useRows('recipes');
  const recipeItems = useRows('recipe_items');
  const [meal, setMeal] = useState<MealType>(params.meal ?? 'dinner');
  const [left, setLeft] = useState(() => mealsLeftByHour(new Date().getHours()));
  const [limit, setLimit] = useState(5);
  const [inCart, setInCart] = useState<string[]>([]);

  const own = useMemo(
    () =>
      recipes.map((r) => {
        // diet and allergens of a recipe follow from its ingredients
        const tags = recipeItems.filter((i) => i.recipe_id === r.id).map((i) => FOOD_MAP[i.food_ref]?.tags ?? null);
        const known = tags.filter((t): t is string[] => t !== null);
        const all = new Set(known.flat().filter((t) => t !== 'vegan' && t !== 'vegetarian'));
        if (known.length && known.every((t) => t.includes('vegan'))) all.add('vegan');
        return { ...recipeToItem(r, recipeItems), tags: [...all] };
      }),
    [recipes, recipeItems],
  );
  const ideas = useMemo(() => suggestMeals({ remaining: rem, mealsLeft: left, meal, profile, own, limit: limit + 1 }), [rem, left, meal, profile, own, limit]);

  const log = (s: MealSuggestion) => {
    logSuggestion(s, date, meal);
    haptic('success');
    if (router.canGoBack()) router.back();
    else router.replace('/nutrition');
  };
  const shop = (s: MealSuggestion) => {
    addToShopping(
      s.items.flatMap((i) => {
        if (!i.food.ref.startsWith('recipe:')) return [{ ref: i.food.ref, name: i.food.name, category: i.food.category ?? undefined, grams: i.grams }];
        const id = i.food.ref.slice(7);
        const total = recipeItems.filter((x) => x.recipe_id === id).reduce((sum, x) => sum + Number(x.amount_g), 0);
        return total > 0 ? recipeIngredients(id, i.grams / total) : [];
      }),
    );
    haptic('light');
    setInCart((c) => [...c, s.id]);
  };

  return (
    <Screen title="Was esse ich noch?" subtitle={openLabel(rem)} back testID="ideas-screen">
      <Segmented options={MEAL_OPTIONS} value={meal} onChange={setMeal} testIDPrefix="ideas-meal" />

      {rem.kcal < MIN_OPEN_KCAL ? (
        <DayFull rem={rem} />
      ) : (
        <>
          {aiAvailability() !== 'disabled' && (
            <List>
              <ListRow icon="camera-outline" title="Kühlschrank fotografieren" subtitle="Gerichte aus dem, was du da hast" testID="ideas-fridge" onPress={() => router.push(`/nutrition/fridge?meal=${meal}`)} />
            </List>
          )}
          <MealsLeft left={left} onChange={setLeft} />
          {ideas.slice(0, limit).map((s) => (
            <IdeaCard key={s.id} idea={s}>
              <Button title="Eintragen" size="sm" icon="add" style={{ flex: 1 }} testID={`idea-log-${s.id}`} onPress={() => log(s)} />
              <Button
                title={inCart.includes(s.id) ? 'Auf der Liste' : 'Einkaufsliste'}
                size="sm"
                variant="secondary"
                icon={inCart.includes(s.id) ? 'checkmark' : 'cart-outline'}
                disabled={inCart.includes(s.id)}
                style={{ flex: 1 }}
                testID={`idea-shop-${s.id}`}
                onPress={() => shop(s)}
              />
            </IdeaCard>
          ))}
          {ideas.length > limit && <Button title="Mehr Ideen" variant="ghost" testID="ideas-more" onPress={() => setLimit(limit + 5)} />}
          <Text variant="small" tone="muted">
            Eingetragen wird unter {MEAL_LABELS_DE[meal]}. Ernährungsform und Allergien aus deinem Profil sind berücksichtigt.
          </Text>
        </>
      )}
    </Screen>
  );
}
