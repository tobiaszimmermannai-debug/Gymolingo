/** Shared parts of "Was esse ich noch?" and "Kühlschrank": open amount, meal choice, suggestion card. */
import { useMemo } from 'react';
import { View } from 'react-native';
import { burnedOn, dayNutrition, formatNumberDE, portionAmount, remainingForDay, todayISO, withExerciseCalories, type MealSuggestion, type MealType } from '@gymolingo/core';
import { Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { IconButton } from '@/ui/Button';
import { colors, spacing } from '@/ui/theme';
import { useProfileOrDefault, useRows } from '@/data/hooks';
import { logFood } from '@/data/actions';

export const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Früh' },
  { value: 'lunch', label: 'Mittag' },
  { value: 'dinner', label: 'Abend' },
  { value: 'snack', label: 'Snack' },
];

/** what is still open today, activity calories included */
export function useOpenToday() {
  const date = todayISO();
  const profile = useProfileOrDefault();
  const meals = useRows('meal_entries');
  const cardio = useRows('cardio_sessions');
  const p = useMemo(() => withExerciseCalories(profile, burnedOn(date, cardio)), [profile, date, cardio]);
  const rem = useMemo(() => remainingForDay(dayNutrition(date, meals).totals, p), [date, meals, p]);
  return { date, profile, rem };
}

type Open = ReturnType<typeof useOpenToday>['rem'];

export const openLabel = (rem: Open) =>
  rem.kcal > 0 ? `Noch ${formatNumberDE(rem.kcal, 0)} kcal und ${formatNumberDE(Math.max(0, rem.protein_g), 0)} g Protein offen` : 'Dein Kalorienziel ist erreicht';

export function logSuggestion(s: MealSuggestion, date: string, meal: MealType) {
  for (const i of s.items) logFood({ date, meal, food: i.food, grams: i.grams, servingLabel: s.source === 'own' ? null : portionAmount(i.food, i.grams) });
}

export function DayFull({ rem }: { rem: Open }) {
  return (
    <Card testID="ideas-full">
      <Text variant="h3">Für heute passt es</Text>
      <Text tone="secondary" style={{ marginTop: 4 }}>
        {rem.protein_g > 15
          ? `Es fehlen noch ${formatNumberDE(rem.protein_g, 0)} g Protein. Wenn du noch etwas isst, dann etwas Mageres wie Magerquark, Skyr oder einen Shake.`
          : 'Wenn du noch Hunger hast: Gemüse macht satt und hat kaum Kalorien.'}
      </Text>
    </Card>
  );
}

export function MealsLeft({ left, onChange }: { left: number; onChange: (n: number) => void }) {
  return (
    <Row>
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium">{left === 1 ? 'Eine Mahlzeit' : `${left} Mahlzeiten`} bis heute Abend</Text>
        <Text variant="small" tone="secondary">
          {left === 1 ? 'Der ganze Rest geht in diese Mahlzeit.' : 'Der Rest wird gleichmäßig verteilt.'}
        </Text>
      </View>
      <IconButton icon="remove" size={36} accessibilityLabel="Weniger Mahlzeiten" testID="ideas-left-minus" onPress={() => onChange(Math.max(1, left - 1))} />
      <IconButton icon="add" size={36} accessibilityLabel="Mehr Mahlzeiten" testID="ideas-left-plus" onPress={() => onChange(Math.min(6, left + 1))} />
    </Row>
  );
}

/** name, nutrients, amounts; `children` = buttons */
export function IdeaCard({ idea: s, children }: { idea: MealSuggestion; children: React.ReactNode }) {
  return (
    <Card padding={spacing.md} testID={`idea-${s.id}`}>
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
      {s.steps && (
        <Text variant="small" style={{ marginTop: spacing.md }}>
          {s.steps}
        </Text>
      )}
      <Row style={{ marginTop: spacing.md }}>{children}</Row>
    </Card>
  );
}
