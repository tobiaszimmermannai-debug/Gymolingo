/** Before the first set: how was the night, how much energy? Bad days get lighter suggestions. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ENERGY_LABELS_DE, READINESS_TEXT_DE, READINESS_TITLE_DE, readinessReason, todayISO } from '@gymolingo/core';
import { Card } from '@/ui/Card';
import { Row } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button, IconButton } from '@/ui/Button';
import { colors, radius, spacing } from '@/ui/theme';
import { setPrefs } from '@/data/store';
import { saveReadiness } from '@/data/actions';
import { haptic } from '@/lib/haptics';
import { useReadiness } from './readiness';

const SLEEP = [
  { hours: 4, label: 'unter 5' },
  { hours: 5, label: '5' },
  { hours: 6, label: '6' },
  { hours: 7, label: '7' },
  { hours: 8, label: '8+' },
];
/** energy 1 … 5 */
const ENERGY = ENERGY_LABELS_DE.map((label, i) => ({ value: i + 1, label }));

function Options({ items, selected, onSelect, testIDPrefix }: { items: { key: number; label: string }[]; selected: number | null; onSelect: (v: number) => void; testIDPrefix: string }) {
  return (
    <Row gap={6}>
      {items.map((o) => {
        const on = o.key === selected;
        return (
          <Pressable
            key={o.key}
            testID={`${testIDPrefix}-${o.key}`}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              haptic('light');
              onSelect(o.key);
            }}
            style={({ pressed }) => ({ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: on ? colors.accent : colors.surface2, opacity: pressed ? 0.8 : 1 })}
          >
            <Text variant="smallMedium" color={on ? colors.onAccent : colors.text} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

export function ReadinessCard({ onApplyAll }: { onApplyAll: () => void }) {
  const r = useReadiness();
  const [editing, setEditing] = useState(false);
  const today = todayISO();
  const complete = r.sleep !== null && r.energy !== null;
  const bucket = r.sleep === null ? null : r.sleep < 5 ? 4 : Math.min(8, Math.floor(r.sleep));

  if (!complete || editing) {
    if (r.skipped && !editing) return null;
    return (
      <Card testID="readiness-ask" padding={spacing.md}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text variant="h3">Wie fit bist du heute?</Text>
            <Text variant="small" tone="secondary">
              An schlechten Tagen werden deine Vorschläge leichter.
            </Text>
          </View>
          <IconButton
            icon="close"
            size={32}
            background="transparent"
            color={colors.textMuted}
            accessibilityLabel="Heute nicht fragen"
            testID="readiness-skip"
            onPress={() => {
              setEditing(false);
              if (!complete) setPrefs({ readinessSkip: today });
            }}
          />
        </Row>
        <Text variant="smallMedium" tone="secondary" style={{ marginTop: spacing.md, marginBottom: 6 }}>
          Schlaf letzte Nacht (Stunden)
        </Text>
        <Options testIDPrefix="sleep" items={SLEEP.map((s) => ({ key: s.hours, label: s.label }))} selected={bucket} onSelect={(h) => saveReadiness(today, { sleep_hours: h })} />
        <Text variant="smallMedium" tone="secondary" style={{ marginTop: spacing.md, marginBottom: 6 }}>
          Energie
        </Text>
        <Options
          testIDPrefix="energy"
          items={ENERGY.map((e) => ({ key: e.value, label: e.label }))}
          selected={r.energy}
          onSelect={(e) => {
            saveReadiness(today, { energy: e });
            if (r.sleep !== null) setEditing(false);
          }}
        />
        {editing && complete && <Button title="Fertig" size="sm" variant="secondary" style={{ marginTop: spacing.md }} onPress={() => setEditing(false)} />}
      </Card>
    );
  }

  const lighter = r.level === 'lighter' || r.level === 'easy';
  return (
    <Card testID="readiness-result" padding={spacing.md}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyMedium" color={lighter && !r.off ? colors.warning : colors.text}>
            {r.off ? READINESS_TITLE_DE.normal : READINESS_TITLE_DE[r.level!]}
          </Text>
          <Text variant="small" tone="secondary">
            {readinessReason(r.sleep, r.energy)}. {r.off ? READINESS_TEXT_DE.normal : READINESS_TEXT_DE[r.level!]}
          </Text>
        </View>
        <Pressable onPress={() => setEditing(true)} hitSlop={10} accessibilityRole="button" testID="readiness-edit">
          <Text variant="smallMedium" tone="accent">
            Ändern
          </Text>
        </Pressable>
      </Row>
      {lighter && (
        <Row style={{ marginTop: spacing.md }}>
          {!r.off && <Button testID="readiness-apply" title="Für alle übernehmen" size="sm" style={{ flex: 1 }} onPress={onApplyAll} />}
          <Button testID="readiness-toggle" title={r.off ? 'Doch leichter' : 'Normal trainieren'} size="sm" variant="secondary" style={{ flex: 1 }} onPress={() => setPrefs({ readinessOff: r.off ? undefined : today })} />
        </Row>
      )}
    </Card>
  );
}
