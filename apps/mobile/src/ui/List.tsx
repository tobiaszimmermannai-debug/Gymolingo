/** Grouped list: one surface, rows separated by hairlines (instead of a stack of bordered cards). */
import { Children, Fragment, isValidElement } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from './theme';
import { Text } from './Text';

export function List({ children, style, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View testID={testID} style={[{ backgroundColor: colors.surface, borderRadius: radius.xl, overflow: 'hidden' }, style]}>
      {rows.map((row, i) => (
        <Fragment key={row.key ?? i}>
          {i > 0 && <View style={{ height: 1, backgroundColor: colors.border, marginLeft: spacing.lg }} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  icon,
  right,
  onPress,
  selected,
  testID,
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  right?: React.ReactNode;
  onPress?: () => void;
  selected?: boolean;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const body = (
    <>
      {icon && <Ionicons name={icon} size={20} color={selected ? colors.accent : colors.textSecondary} style={{ width: 22 }} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyMedium" numberOfLines={1} color={selected ? colors.accent : colors.text}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="small" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {right ?? (selected ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : onPress ? <Ionicons name="chevron-forward" size={16} color={colors.textMuted} /> : null)}
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: subtitle ? 11 : 14, minHeight: 52 };
  if (!onPress)
    return (
      <View testID={testID} style={style}>
        {body}
      </View>
    );
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [style, pressed && { backgroundColor: colors.surface2 }]}
    >
      {body}
    </Pressable>
  );
}
