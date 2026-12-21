import { useLocalSearchParams } from 'expo-router';
import { RecordingPlayer } from '@/features/formcheck/Player';

export default function RecordingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RecordingPlayer id={id} />;
}
