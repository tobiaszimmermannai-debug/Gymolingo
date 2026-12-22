import { useLocalSearchParams } from 'expo-router';
import { CompareView } from '@/features/formcheck/Compare';

export default function CompareScreen() {
  const { item, id } = useLocalSearchParams<{ item: string; id?: string }>();
  return <CompareView group={item} right={id} />;
}
