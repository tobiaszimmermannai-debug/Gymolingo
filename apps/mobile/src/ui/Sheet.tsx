/** Bottom sheet for a short choice: title, content, tap outside or X closes it. */
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, MAX_CONTENT_WIDTH, radius, spacing } from './theme';
import { Text } from './Text';
import { IconButton } from './Button';

export function Sheet({ visible, onClose, title, subtitle, children, testID }: { visible: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode; testID?: string }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Schließen" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
        <View testID={testID} style={{ width: '100%', maxWidth: MAX_CONTENT_WIDTH + spacing.lg * 2, maxHeight: height * 0.86, alignSelf: 'center', backgroundColor: colors.bgElevated, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingTop: spacing.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="h2">{title}</Text>
              {subtitle && (
                <Text variant="small" tone="secondary">
                  {subtitle}
                </Text>
              )}
            </View>
            <IconButton icon="close" size={36} accessibilityLabel="Schließen" onPress={onClose} testID={testID ? `${testID}-close` : undefined} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
