import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { burnedOn, dayNutrition, FOOD_MAP, formatNumberDE, MEAL_LABELS_DE, mealsLeftByHour, MIN_OPEN_KCAL, portionAmount, remainingForDay, suggestMeals, todayISO, withExerciseCalories, type MealSuggestion, type MealType } from '@gymolingo/core';
import { Screen, Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button, IconButton } from '@/ui/Button';
import { Segmented } from '@/ui/Chip';
import { colors, spacing } from '@/ui/theme';
import { useProfileOrDefault, useRows } from '@/data/hooks';
import { logFood } from '@/data/actions';
import { recipeToItem } from '@/features/foods';
import { addToShopping, recipeIngredients } from '@/features/shopping';
import { haptic } from '@/lib/haptics';

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Früh' },
  { value: 'lunch', label: 'Mittag' },
  { value: 'dinner', label: 'Abend' },
  { value: 'snack', label: 'Snack' },
];

/** "Was esse ich noch?": meals that fit the calories and protein that are still open today. */
export default function MealIdeas() {
  const params = useLocalSearchParams<{ meal?: MealType }>();
  const date = todayISO();
  const profile = useProfileOrDefault();
  const meals = useRows('meal_entries');
  const cardio = useRows('cardio_sessions');
  const recipes = useRows('recipes');
  const recipeItems = useRows('recipe_items');
  const [meal, setMeal] = useState<MealType>(params.meal ?? 'dinner');
  const [left, setLeft] = useState(() => mealsLeftByHour(new Date().getHours()));
  const [limit, setLimit] = useState(5);
  const [inCart, setInCart] = useState<string[]>([]);

  const p = useMemo(() => withExerciseCalories(profile, burnedOn(date, cardio)), [profile, date, cardio]);
  const rem = useMemo(() => remainingForDay(dayNutrition(date, meals).totals, p), [date, meals, p]);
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
    for (const i of s.items) logFood({ date, meal, food: i.food, grams: i.grams, servingLabel: s.source === 'own' ? null : portionAmount(i.food, i.grams) });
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
    <Screen title="Was esse ich noch?" subtitle={rem.kcal > 0 ? `Noch ${formatNumberDE(rem.kcal, 0)} kcal und ${formatNumberDE(Math.max(0, rem.protein_g), 0)} g Protein offen` : 'Dein Kalorienziel ist erreicht'} back testID="ideas-screen">
      <Segmented options={MEALS} value={meal} onChange={setMeal} testIDPrefix="ideas-meal" />

      {rem.kcal < MIN_OPEN_KCAL ? (
        <Card testID="ideas-full">
          <Text variant="h3">Für heute passt es</Text>
          <Text tone="secondary" style={{ marginTop: 4 }}>
            {rem.protein_g > 15
              ? `Es fehlen noch ${formatNumberDE(rem.protein_g, 0)} g Protein. Wenn du noch etwas isst, dann etwas Mageres wie Magerquark, Skyr oder einen Shake.`
              : 'Wenn du noch Hunger hast: Gemüse macht satt und hat kaum Kalorien.'}
          </Text>
        </Card>
      ) : (
        <>
          <Row>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium">
                {left === 1 ? 'Eine Mahlzeit' : `${left} Mahlzeiten`} bis heute Abend
              </Text>
              <Text variant="small" tone="secondary">
                {left === 1 ? 'Der ganze Rest geht in diese Mahlzeit.' : 'Der Rest wird gleichmäßig verteilt.'}
              </Text>
            </View>
            <IconButton icon="remove" size={36} accessibilityLabel="Weniger Mahlzeiten" testID="ideas-left-minus" onPress={() => setLeft(Math.max(1, left - 1))} />
            <IconButton icon="add" size={36} accessibilityLabel="Mehr Mahlzeiten" testID="ideas-left-plus" onPress={() => setLeft(Math.min(6, left + 1))} />
          </Row>

          {ideas.slice(0, limit).map((s) => (
            <Card key={s.id} padding={spacing.md} testID={`idea-${s.id}`}>
              <Text variant="h3">{s.name}</Text>
              <Text variant="smallMedium" color={colors.text} style={{ marginTop: 2 }}>
                {formatNumberDE(s.totals.kcal, 0)} kcal, {formatNumberDE(s.totals.protein_g, 0)} g Protein
              </Text>
              <Text variant="small" tone="secondary">
                {formatNumberDE(s.totals.carbs_g, 0)} g Kohlenhydrate, {formatNumberDE(s.totals.fat_g, 0)} g Fett
              </Text>
              <View style={{ marginTop: spacing.md, gap: 4 }}>
                {s.source === 'own' ? (
                  <Text variant="small">Dein Rezept, {formatNumberDE(s.items[0].grams / (s.items[0].food.servings[0]?.grams || s.items[0].grams), 1)} Portionen</Text>
                ) : (
                  s.items.map((i) => (
                    <Row key={i.food.ref}>
                      <Text variant="small" style={{ width: 76 }}>
                        {portionAmount(i.food, i.grams)}
                      </Text>
                      <Text variant="small" tone="secondary" style={{ flex: 1 }}>
                        {i.food.name}
                      </Text>
                    </Row>
                  ))
                )}
              </View>
              <Row style={{ marginTop: spacing.md }}>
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
              </Row>
            </Card>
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
