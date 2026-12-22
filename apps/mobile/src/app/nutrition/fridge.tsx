import { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { FOOD_MAP, foodWarnings, MEAL_LABELS_DE, mealsLeftByHour, MIN_OPEN_KCAL, PANTRY_CHOICES, shoppingAmount, suggestFromStock, todayISO, type FoodItem, type MealType } from '@gymolingo/core';
import { Screen, Row, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button, IconButton } from '@/ui/Button';
import { ChipGroup, Segmented } from '@/ui/Chip';
import { Input } from '@/ui/Input';
import { List, ListRow } from '@/ui/List';
import { Sheet } from '@/ui/Sheet';
import { colors, radius, spacing } from '@/ui/theme';
import { persistOffFood, useFoodSearch } from '@/features/foods';
import { addToFridge, cooked, fridgeStock, moreDishes, removeFromFridge, scanFridge, setPantry, useFridge } from '@/features/fridge';
import { DayFull, IdeaCard, logSuggestion, MEAL_OPTIONS, MealsLeft, openLabel, useOpenToday } from '@/features/MealIdeas';
import { AiError, useAiAvailability } from '@/lib/ai';
import { prepareForAi } from '@/lib/imageResize';
import { haptic } from '@/lib/haptics';

const MAX_PHOTOS = 3;

/** "Kühlschrank-Foto": what is at home becomes meals that fit the open calories and protein. */
export default function Fridge() {
  const params = useLocalSearchParams<{ meal?: MealType }>();
  const { date, profile, rem } = useOpenToday();
  const { fridge, pantry } = useFridge();
  const availability = useAiAvailability();
  const [photos, setPhotos] = useState<string[]>([]);
  const [retake, setRetake] = useState(false);
  const [meal, setMeal] = useState<MealType>(params.meal ?? 'dinner');
  const [left, setLeft] = useState(() => mealsLeftByHour(new Date().getHours()));
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [showPantry, setShowPantry] = useState(false);

  const ideas = useMemo(
    () => (fridge ? suggestFromStock({ stock: fridgeStock(fridge, pantry), dishes: fridge.dishes, remaining: rem, mealsLeft: left, meal, profile, limit: 8 }) : []),
    [fridge, pantry, rem, left, meal, profile],
  );
  const ask = () => ({ meal, profile, target: { kcal: rem.kcal / left, protein_g: Math.max(0, rem.protein_g / left) } });

  const pick = async (camera: boolean) => {
    setMessage(null);
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setMessage('Kamera-Zugriff wurde nicht erlaubt.');
    }
    const free = MAX_PHOTOS - photos.length;
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync({ ...opts, allowsMultipleSelection: free > 1, selectionLimit: free });
    if (!res.canceled) setPhotos((p) => [...p, ...res.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
  };

  const run = async (task: () => Promise<string | null>) => {
    setLoading(true);
    setMessage(null);
    try {
      setMessage(await task());
    } catch (e) {
      setMessage(e instanceof AiError ? e.message : 'Das hat nicht geklappt. Bitte erneut versuchen.');
    } finally {
      setLoading(false);
    }
  };
  const scan = () =>
    run(async () => {
      // labels must stay readable, so a little larger than for a single meal
      const images = await Promise.all(photos.map((uri) => prepareForAi(uri, 1280)));
      const r = await scanFridge(images, ask());
      if (!r.ok) return r.note || 'Auf den Fotos sind keine Lebensmittel zu erkennen.';
      haptic('success');
      setPhotos([]);
      setRetake(false);
      return null;
    });
  const more = () => run(async () => ((await moreDishes(ask())) ? null : 'Gerade fällt der KI nichts Neues ein. Füg eine Zutat hinzu oder mach ein neues Foto.'));

  const choices = PANTRY_CHOICES.filter((c) => foodWarnings(FOOD_MAP[`builtin:${c.value}`], profile).length === 0);
  const pantryChips = <ChipGroup multi options={choices} value={pantry} onChange={(v) => setPantry(v as string[])} testIDPrefix="pantry" />;
  const error = message && (
    <Text tone="secondary" testID="fridge-message">
      {message}
    </Text>
  );

  if (rem.kcal < MIN_OPEN_KCAL)
    return (
      <Screen title="Kühlschrank" subtitle={openLabel(rem)} back testID="fridge-screen">
        <DayFull rem={rem} />
      </Screen>
    );

  if (availability !== 'ok' && !fridge)
    return (
      <Screen title="Kühlschrank" back testID="fridge-screen">
        <Card testID="fridge-unavailable">
          <Text variant="h3">{availability === 'disabled' ? 'KI ist deaktiviert' : 'Gemini-Schlüssel fehlt'}</Text>
          <Text tone="secondary" style={{ marginTop: 6 }}>
            {availability === 'disabled' ? 'Diese Installation läuft ohne KI.' : 'Mit einem kostenlosen Gemini-Schlüssel erkennt die App, was du da hast.'}
          </Text>
          {availability === 'no_key' && <Button title="Schlüssel einrichten" style={{ marginTop: spacing.md }} onPress={() => router.push('/settings/ai')} />}
        </Card>
      </Screen>
    );

  // own keys: photo step and result each start at the top
  if (!fridge || retake)
    return (
      <Screen key="photo" title="Kühlschrank" subtitle={openLabel(rem)} back testID="fridge-screen">
        <Text tone="secondary">Fotografier Kühlschrank, Tiefkühler oder Vorratsschrank. Die App schlägt dir Gerichte daraus vor.</Text>
        <Row gap={spacing.sm}>
          {Array.from({ length: MAX_PHOTOS }, (_, i) =>
            photos[i] ? (
              <View key={i} style={{ flex: 1 }} testID="fridge-photo">
                <Image source={{ uri: photos[i] }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.lg, backgroundColor: colors.surface }} resizeMode="cover" accessibilityLabel={`Foto ${i + 1}`} />
                <View style={{ position: 'absolute', top: 6, right: 6 }}>
                  <IconButton icon="close" size={32} accessibilityLabel={`Foto ${i + 1} entfernen`} onPress={() => setPhotos((p) => p.filter((_, j) => j !== i))} />
                </View>
              </View>
            ) : (
              <View key={i} style={{ flex: 1, aspectRatio: 3 / 4, borderRadius: radius.lg, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Text tone="muted">{i + 1}</Text>
              </View>
            ),
          )}
        </Row>
        <Row>
          <Button title="Kamera" icon="camera-outline" variant="secondary" style={{ flex: 1 }} disabled={loading || photos.length >= MAX_PHOTOS} onPress={() => pick(true)} />
          <Button title="Galerie" icon="images-outline" variant="secondary" style={{ flex: 1 }} disabled={loading || photos.length >= MAX_PHOTOS} onPress={() => pick(false)} testID="fridge-gallery" />
        </Row>
        <List>
          <ListRow icon="file-tray-stacked-outline" title="Hast du immer da" subtitle={choices.filter((c) => pantry.includes(c.value)).map((c) => c.label).join(', ') || 'Nichts ausgewählt'} testID="fridge-pantry" onPress={() => setShowPantry(true)} />
        </List>
        <Button title="Gerichte finden" onPress={scan} disabled={!photos.length || loading} loading={loading} testID="fridge-scan" />
        {loading && <Text tone="secondary">Das kann bis zu einer Minute dauern.</Text>}
        {error}
        {fridge && !loading && <Button title="Zurück zu den Gerichten" variant="ghost" onPress={() => setRetake(false)} />}
        <Text variant="small" tone="muted">
          Zur Erkennung gehen die Fotos an Google Gemini. Die App speichert sie nicht.
        </Text>
        <Sheet visible={showPantry} onClose={() => setShowPantry(false)} title="Hast du immer da" subtitle="Das zählt mit, auch wenn es nicht auf dem Foto ist." testID="pantry-sheet">
          {pantryChips}
        </Sheet>
      </Screen>
    );

  const days = Math.round((Date.parse(todayISO()) - Date.parse(fridge.day)) / 86400000);
  const n = fridge.stock.length;

  return (
    <Screen key="result" title="Kühlschrank" subtitle={openLabel(rem)} back testID="fridge-screen">
      <Segmented options={MEAL_OPTIONS} value={meal} onChange={setMeal} testIDPrefix="ideas-meal" />
      <List>
        <ListRow
          icon="basket-outline"
          title={`${n} ${n === 1 ? 'Zutat' : 'Zutaten'}, Foto von ${days <= 0 ? 'heute' : days === 1 ? 'gestern' : `vor ${days} Tagen`}`}
          subtitle={fridge.stock.map((s) => s.food.name.replace(/\s*\([^)]*\)/g, '')).join(', ') || 'Tippe, um Zutaten hinzuzufügen'}
          testID="fridge-edit"
          onPress={() => setEdit(true)}
        />
      </List>
      <MealsLeft left={left} onChange={setLeft} />

      {ideas.map((s) => (
        <IdeaCard key={s.id} idea={s}>
          <Button
            title="Eintragen"
            size="sm"
            icon="add"
            style={{ flex: 1 }}
            testID={`idea-log-${s.id}`}
            onPress={() => {
              logSuggestion(s, date, meal);
              cooked(s);
              haptic('success');
              router.dismissTo('/nutrition' as never);
            }}
          />
        </IdeaCard>
      ))}
      {ideas.length === 0 && (
        <Text tone="secondary" testID="fridge-empty">
          Dafür ist gerade kein passendes Gericht dabei. Wähl eine andere Mahlzeit oder hol dir andere Gerichte.
        </Text>
      )}
      {error}
      <Row>
        {availability === 'ok' && <Button title="Andere Gerichte" icon="refresh" variant="secondary" style={{ flex: 1 }} loading={loading} disabled={loading} testID="fridge-more" onPress={more} />}
        {availability === 'ok' && (
          <Button
            title="Neues Foto"
            icon="camera-outline"
            variant="secondary"
            style={{ flex: 1 }}
            disabled={loading}
            testID="fridge-retake"
            onPress={() => {
              setMessage(null);
              setRetake(true);
            }}
          />
        )}
      </Row>
      <Text variant="small" tone="muted">
        Eingetragen wird unter {MEAL_LABELS_DE[meal]}. Zutaten und Mengen vom Foto sind geschätzt
        {profile.allergies.length + profile.intolerances.length > 0 ? ', Allergene auch. Prüf im Zweifel das Etikett.' : '.'}
      </Text>

      <Ingredients visible={edit} onClose={() => setEdit(false)} stock={fridge.stock} pantryChips={pantryChips} />
    </Screen>
  );
}

/** correct what was recognised: remove, add, pantry */
function Ingredients({ visible, onClose, stock, pantryChips }: { visible: boolean; onClose: () => void; stock: { food: FoodItem; grams: number | null }[]; pantryChips: React.ReactNode }) {
  const [q, setQ] = useState('');
  const search = useFoodSearch(q);
  const known = new Set(stock.map((s) => s.food.ref));
  const results = q.trim() ? [...search.own.filter((f) => !f.ref.startsWith('recipe:')), ...search.builtin, ...search.off].filter((f) => !known.has(f.ref)).slice(0, 6) : [];
  const add = (f: FoodItem) => {
    addToFridge(f.source === 'off' ? persistOffFood(f) : f);
    haptic('light');
    setQ('');
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Deine Zutaten" subtitle="Stimmt etwas nicht? Die Gerichte passen sich sofort an." testID="fridge-sheet">
      <Input placeholder="Zutat hinzufügen" value={q} onChangeText={setQ} testID="fridge-add" />
      {results.length > 0 && (
        <List>
          {results.map((f, i) => (
            <ListRow key={f.ref} icon="add" title={f.name} subtitle={f.brand ?? undefined} testID={`fridge-add-${i}`} onPress={() => add(f)} />
          ))}
        </List>
      )}
      {stock.length > 0 && (
        <List>
          {stock.map((s) => (
            <ListRow
              key={s.food.ref}
              title={s.food.name}
              subtitle={s.grams ? `ca. ${shoppingAmount({ grams: s.grams, ref: s.food.ref, name: s.food.name })}` : undefined}
              testID="fridge-item"
              right={<IconButton icon="close" size={32} background="transparent" color={colors.textMuted} accessibilityLabel={`${s.food.name} entfernen`} onPress={() => removeFromFridge(s.food.ref)} />}
            />
          ))}
        </List>
      )}
      <Section title="Hast du immer da">{pantryChips}</Section>
    </Sheet>
  );
}
