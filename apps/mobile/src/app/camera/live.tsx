import { useLocalSearchParams } from 'expo-router';
import { FORM_EXERCISE_MAP, type FormExerciseId } from '@gymolingo/core';
import { LiveView } from '@/features/formcheck/LiveView';
import { useFormSettings } from '@/features/formcheck/settings';

export default function LiveFormCheck() {
  const { exercise, session, ex } = useLocalSearchParams<{ exercise?: string; session?: string; ex?: string }>();
  const settings = useFormSettings();
  const id = (exercise && exercise in FORM_EXERCISE_MAP ? exercise : settings.exercise) as FormExerciseId;
  return <LiveView initialExercise={id} workout={session && ex ? { sessionId: session, exerciseId: ex } : undefined} />;
}
