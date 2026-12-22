/** "Gerät besetzt": do another exercise in the meantime or replace the exercise for today. */
import { useMemo } from 'react';
import { alternativesFor, EQUIPMENT_LABELS_DE, EXERCISES, formatKg, meantimeExercises, MUSCLE_LABELS_DE, transferWeight, type ExerciseDef, type WorkoutSet } from '@gymolingo/core';
import { Sheet } from '@/ui/Sheet';
import { List, ListRow } from '@/ui/List';
import { Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { insertExerciseBefore, moveExerciseBefore, replaceExercise, suggestionFor, type ExerciseConfig } from '@/data/actions';
import { useDB } from '@/data/store';
import { useExerciseLookup, useProfileOrDefault, useRows } from '@/data/hooks';
import { defaultConfig, planStructure, toExerciseConfigs } from '@/features/planner';
import { haptic } from '@/lib/haptics';

export function BusySheet({ visible, onClose, sessionId, exercise, groups }: { visible: boolean; onClose: () => void; sessionId: string; exercise: ExerciseDef; groups: [string, WorkoutSet[]][] }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={`${exercise.name} besetzt`} subtitle="Mach so lange etwas anderes oder tausche die Übung." testID="busy-sheet">
      {visible && <BusyContent onClose={onClose} sessionId={sessionId} exercise={exercise} groups={groups} />}
    </Sheet>
  );
}

function BusyContent({ onClose, sessionId, exercise, groups }: { onClose: () => void; sessionId: string; exercise: ExerciseDef; groups: [string, WorkoutSet[]][] }) {
  const lookup = useExerciseLookup();
  const profile = useProfileOrDefault();
  const custom = useRows('custom_exercises');
  const allSets = useRows('workout_sets');
  const plans = useRows('workout_plans');
  const days = useRows('plan_days');
  const planExercises = useRows('plan_exercises');
  const planDayId = useDB((s) => s.tables.workout_sessions[sessionId]?.plan_day_id ?? null);

  const inSession = groups.map(([id]) => id);
  const { meantime, planConfigs } = useMemo(() => {
    const plan = plans.find((p) => p.is_active);
    const configs = new Map<string, ExerciseConfig>();
    const other: { exercise: ExerciseDef; day: string }[] = [];
    if (plan)
      for (const d of planStructure(plan, days, planExercises).days) {
        if (d.day.id === planDayId) continue;
        for (const c of toExerciseConfigs(d.exercises, lookup)) {
          other.push({ exercise: c.exercise, day: d.day.name });
          if (!configs.has(c.exercise.id)) configs.set(c.exercise.id, c);
        }
      }
    const open = groups.filter(([, sets]) => sets.some((s) => !s.completed)).flatMap(([id]) => lookup(id) ?? []);
    return { meantime: meantimeExercises({ busy: exercise, open, plan: other, inSession }), planConfigs: configs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, plans, days, planExercises, planDayId, exercise, lookup]);

  const current = groups.find(([id]) => id === exercise.id)?.[1] ?? [];
  const weight = current.find((s) => s.set_type !== 'warmup' && !s.completed)?.weight_kg ?? current[current.length - 1]?.weight_kg ?? 0;
  const known = useMemo(() => [...new Set(allSets.filter((s) => s.completed && s.set_type !== 'warmup').map((s) => s.exercise_id))], [allSets]);
  const alternatives = useMemo(() => {
    const catalog: ExerciseDef[] = [...EXERCISES, ...custom.flatMap((c) => lookup(c.id) ?? [])];
    return alternativesFor(exercise, catalog, { exclude: inSession, equipment: profile.equipment, known, limit: 5 }).map((alt) => {
      const cfg = defaultConfig(alt);
      const s = suggestionFor(cfg, sessionId);
      const own = s.kind !== 'first_time';
      const start = own ? s.weight_kg : transferWeight(exercise, alt, weight);
      const text = own ? `${formatKg(s.weight_kg)}, aus deinem Verlauf` : alt.is_bodyweight ? 'Körpergewicht' : start ? `Start mit etwa ${formatKg(start)} (geschätzt)` : 'Gewicht vorsichtig antesten';
      return { alt, cfg, start: own ? null : start, text };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise, custom, lookup, profile.equipment, known, weight, sessionId]);

  const done = () => {
    haptic('success');
    onClose();
  };

  return (
    <>
      <Section title="Inzwischen machen">
        {meantime.length ? (
          <List>
            {meantime.map((m) => (
              <ListRow
                key={m.exercise.id}
                testID={`meantime-${m.exercise.id}`}
                title={m.exercise.name}
                subtitle={m.source === 'today' ? m.fresh ? 'Heute dran, andere Muskeln' : 'Heute dran, gleiche Muskeln' : `Aus „${m.day}“, ${MUSCLE_LABELS_DE[m.exercise.primary_muscle]}`}
                icon={m.source === 'today' ? 'arrow-up-outline' : 'add-outline'}
                onPress={() => {
                  if (m.source === 'today') moveExerciseBefore(sessionId, m.exercise.id, exercise.id);
                  else insertExerciseBefore(sessionId, planConfigs.get(m.exercise.id) ?? defaultConfig(m.exercise), exercise.id);
                  done();
                }}
              />
            ))}
          </List>
        ) : (
          <Text variant="small" tone="secondary">
            In deinem Plan ist gerade nichts Passendes offen. Tausche die Übung oder warte kurz.
          </Text>
        )}
      </Section>
      <Section title="Ersetzen durch">
        {alternatives.length ? (
          <List>
            {alternatives.map(({ alt, cfg, start, text }) => (
              <ListRow
                key={alt.id}
                testID={`replace-${alt.id}`}
                title={alt.name}
                subtitle={`${EQUIPMENT_LABELS_DE[alt.equipment]}. ${text}`}
                icon="swap-horizontal-outline"
                onPress={() => {
                  replaceExercise(sessionId, exercise.id, cfg, start);
                  done();
                }}
              />
            ))}
          </List>
        ) : (
          <Text variant="small" tone="secondary">
            Mit deinen Geräten gibt es keine passende Alternative. Unter „Übung hinzufügen“ findest du alle Übungen.
          </Text>
        )}
      </Section>
    </>
  );
}
