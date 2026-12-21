import { useLocalSearchParams } from 'expo-router';
import { LiveView } from '@/features/formcheck/LiveView';
import { useFormSettings } from '@/features/formcheck/settings';

export default function LiveFormCheck() {
  const { item, exercise, session, ex } = useLocalSearchParams<{ item?: string; exercise?: string; session?: string; ex?: string }>();
  const settings = useFormSettings();
  // item: catalog, custom or pattern id; ex: exercise of the running workout
  const initial = item || ex || exercise || settings.item;
  return <LiveView initialItem={initial} workout={session && ex ? { sessionId: session, exerciseId: ex } : undefined} />;
}
