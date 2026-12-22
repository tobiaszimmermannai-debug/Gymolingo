import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { Tabs } from 'expo-router/js-tabs';
import { colors, fonts } from './theme';
import { Text } from './Text';
import { haptic } from '@/lib/haptics';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  index: ['home', 'home-outline'],
  training: ['barbell', 'barbell-outline'],
  camera: ['videocam', 'videocam-outline'],
  nutrition: ['restaurant', 'restaurant-outline'],
  progress: ['stats-chart', 'stats-chart-outline'],
  community: ['people', 'people-outline'],
};

/** Every tab looks the same: 44×28 icon slot + one label line; only the open tab is filled and blue. */
export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: 6,
        backgroundColor: colors.bg,
        zIndex: 10,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        alignItems: 'center',
      }}
    >
      <View style={{ flexDirection: 'row', width: '100%', maxWidth: 560 }}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = descriptors[route.key]?.options.title ?? route.name;
          const [on, off] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline'];
          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                haptic('light');
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: 'center', gap: 2, paddingVertical: 2, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 44, height: 28, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={focused ? on : off} size={21} color={focused ? colors.accent : colors.textMuted} />
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontFamily: focused ? fonts.semibold : fonts.medium, fontSize: 11, lineHeight: 14 }} color={focused ? colors.text : colors.textMuted}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
