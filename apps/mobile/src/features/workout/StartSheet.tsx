/** "Was trainierst du?": the workouts done lately first, everything else one tap away. */
import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { formatDateDE, recommendPlanDays, todayISO } from '@gymolingo/core';
import { Button } from '@/ui/Button';
import { Badge } from '@/ui/Chip';
import { List, ListRow } from '@/ui/List';
import { Section } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { startWorkout } from '@/data/actions';
import { useExerciseLookup, useRows } from '@/data/hooks';
import { useActivePlan } from '@/features/today';
import { planStructure } from '@/features/planner';
import { startWorkoutForDay } from '@/features/workoutStart';

export function StartSheet({ visible, onClose, nextDayId }: { visible: boolean; onClose: () => void; nextDayId: string | null }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Was trainierst du?" testID="start-sheet">
      {visible && <Choices onClose={onClose} nextDayId={nextDayId} />}
    </Sheet>
  );
}

function Choices({ onClose, nextDayId }: { onClose: () => void; nextDayId: string | null }) {
  const plans = useRows('workout_plans');
  const planDays = useRows('plan_days');
  const planExercises = useRows('plan_exercises');
  const sessions = useRows('workout_sessions');
  const active = useActivePlan();
  const lookup = useExerciseLookup();
  const [all, setAll] = useState(false);

  const { recommended, others } = useMemo(() => {
    const days = plans.flatMap((plan) => planStructure(plan, planDays, planExercises).days.filter((d) => d.exercises.length > 0).map((d) => ({ ...d, plan })));
    const byId = new Map(days.map((d) => [d.day.id, d]));
    const ids = recommendPlanDays(sessions, [...byId.keys()], active?.days.map((d) => d.day.id) ?? [], todayISO());
    return { recommended: ids.map((id) => byId.get(id)!), others: days.filter((d) => !ids.includes(d.day.id)) };
  }, [plans, planDays, planExercises, sessions, active]);

  const lastDone = (dayId: string) => sessions.filter((s) => s.plan_day_id === dayId && s.status === 'completed').reduce<string | null>((m, s) => (m && m > s.date ? m : s.date), null);

  const row = ({ day, exercises, plan }: (typeof recommended)[number]) => {
    const last = lastDone(day.id);
    return (
      <ListRow
        key={day.id}
        testID={`start-choice-${day.name}`}
        icon="barbell-outline"
        title={day.name}
        subtitle={`${plans.length > 1 ? `${plan.name}, ` : ''}${exercises.length} ${exercises.length === 1 ? 'Übung' : 'Übungen'}, ${last ? `zuletzt ${formatDateDE(last, true)}` : 'noch nicht trainiert'}`}
        right={day.id === nextDayId ? <Badge label="Als Nächstes" /> : undefined}
        onPress={() => {
          onClose();
          startWorkoutForDay(day.name, day.id, exercises, lookup);
          router.push('/workout/active');
        }}
      />
    );
  };

  return (
    <>
      {recommended.length > 0 && (
        <Section title="Empfohlen">
          <List>{recommended.map(row)}</List>
        </Section>
      )}
      {others.length > 0 &&
        (all ? (
          <Section title="Weitere">
            <List>{others.map(row)}</List>
          </Section>
        ) : (
          <Button title={`Alle anzeigen (${others.length} weitere)`} variant="secondary" onPress={() => setAll(true)} testID="start-show-all" />
        ))}
      <Button
        title="Freies Training"
        icon="add"
        variant="outline"
        testID="start-choice-free"
        onPress={() => {
          onClose();
          startWorkout({ name: 'Freies Training', planDayId: null, exercises: [] });
          router.push('/workout/active');
        }}
      />
    </>
  );
}
