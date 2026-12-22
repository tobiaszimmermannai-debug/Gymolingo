import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { shoppingAmount, shoppingGroups, shoppingText, type ShoppingItem } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button, IconButton } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { List } from '@/ui/List';
import { colors, spacing } from '@/ui/theme';
import { addLastWeek, addToShopping, clearChecked, clearShopping, removeShopping, toggleShopping, useShopping } from '@/features/shopping';
import { confirm, notify } from '@/lib/dialog';
import { haptic } from '@/lib/haptics';
import { shareText } from '@/lib/shareText';

function ItemRow({ item }: { item: ShoppingItem }) {
  const amount = shoppingAmount(item);
  return (
    <Pressable
      testID="shopping-item"
      accessibilityRole="checkbox"
      accessibilityState={{ checked: item.checked }}
      accessibilityLabel={`${item.name}${amount ? `, ${amount}` : ''}`}
      onPress={() => {
        haptic('light');
        toggleShopping(item.id);
      }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.sm, minHeight: 50, backgroundColor: pressed ? colors.surface2 : 'transparent' })}
    >
      <Ionicons name={item.checked ? 'checkbox' : 'square-outline'} size={22} color={item.checked ? colors.accent : colors.textMuted} />
      <Text variant="bodyMedium" numberOfLines={2} color={item.checked ? colors.textMuted : colors.text} style={{ flex: 1, textDecorationLine: item.checked ? 'line-through' : 'none' }}>
        {item.name}
      </Text>
      <Text variant="small" tone={item.checked ? 'muted' : 'secondary'}>
        {amount}
      </Text>
      <IconButton icon="close" size={34} background="transparent" color={colors.textMuted} accessibilityLabel={`${item.name} entfernen`} onPress={() => removeShopping(item.id)} />
    </Pressable>
  );
}

/** Shopping list, sorted by aisle; stays on this device. */
export default function Shopping() {
  const list = useShopping();
  const [text, setText] = useState('');
  const open = list.filter((i) => !i.checked).length;
  const done = list.length - open;

  const add = () => {
    const name = text.trim();
    if (!name) return;
    addToShopping([{ ref: null, name, grams: null }]);
    setText('');
  };
  const lastWeek = () => {
    const n = addLastWeek();
    if (!n) notify('Nichts gefunden', 'In den letzten 7 Tagen sind keine Lebensmittel eingetragen.');
  };

  return (
    <Screen
      title="Einkaufsliste"
      subtitle={list.length ? `${open} offen${done ? `, ${done} im Wagen` : ''}` : undefined}
      back
      testID="shopping-screen"
      right={
        open > 0 ? (
          <IconButton
            icon="share-outline"
            accessibilityLabel="Liste teilen"
            testID="shopping-share"
            onPress={async () => {
              const r = await shareText('Einkaufsliste', shoppingText(list));
              if (r === 'copied') notify('Kopiert', 'Die Liste ist in der Zwischenablage.');
              if (r === 'failed') notify('Teilen geht hier nicht', 'Dein Browser erlaubt weder Teilen noch Kopieren.');
            }}
          />
        ) : undefined
      }
    >
      <Row>
        <Input containerStyle={{ flex: 1 }} placeholder="Etwas hinzufügen" value={text} onChangeText={setText} onSubmitEditing={add} returnKeyType="done" blurOnSubmit={false} testID="shopping-input" accessibilityLabel="Etwas hinzufügen" />
        <IconButton icon="add" size={48} background={colors.accent} color={colors.onAccent} accessibilityLabel="Hinzufügen" testID="shopping-add" onPress={add} />
      </Row>

      {list.length === 0 && <Text tone="secondary">Noch leer. Hol dir die Zutaten aus einem Rezept, aus „Was esse ich noch?“ oder übernimm, was du letzte Woche gegessen hast.</Text>}

      {shoppingGroups(list).map((g) => (
        <Section key={g.aisle} title={g.aisle}>
          <List>
            {g.items.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
          </List>
        </Section>
      ))}

      <View style={{ gap: spacing.sm }}>
        <Row>
          <Button title="Letzte Woche" icon="repeat" variant="secondary" size="sm" style={{ flex: 1 }} testID="shopping-week" onPress={lastWeek} />
          <Button title="Aus Rezept" icon="book-outline" variant="secondary" size="sm" style={{ flex: 1 }} onPress={() => router.push('/nutrition/recipes')} />
        </Row>
        {done > 0 && <Button title="Erledigtes entfernen" variant="ghost" size="sm" testID="shopping-clear-done" onPress={clearChecked} />}
        {list.length > 0 && (
          <Button
            title="Liste leeren"
            variant="ghost"
            size="sm"
            onPress={async () => {
              if (await confirm('Liste leeren?', 'Alle Einträge werden entfernt.', 'Leeren', true)) clearShopping();
            }}
          />
        )}
      </View>
    </Screen>
  );
}
