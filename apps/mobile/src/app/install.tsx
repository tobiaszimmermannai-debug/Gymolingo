import { useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { ChipGroup, Segmented } from '@/ui/Chip';
import { colors, radius, spacing } from '@/ui/theme';
import { setPrefs, useDB } from '@/data/store';
import { isBackendConfigured } from '@/lib/supabase';
import { canInstall, installTarget, useInstallPrompt, type SafariLayout } from '@/lib/pwa';
import { copyInvite, inviteUrl } from '@/features/invite';

/** Pictures: scripts/install-guide-images.mjs (378 pt wide, h = height in pt) */
type Step = { title: string; text?: string; image?: ImageSourcePropType; h?: number; alt?: string };

const LIST = 'Fehlt der Eintrag, tippe ganz unten auf „Aktionen bearbeiten“ und füge ihn hinzu.';
const DONE: Step = { title: 'Fertig, Icon antippen', text: 'Gymbuddy liegt jetzt bei deinen Apps.', image: require('@/assets/images/install/done.webp'), h: 268, alt: 'Home-Bildschirm mit dem Gymbuddy-Icon' };
const ADD: Step = { title: '„Hinzufügen“ antippen', text: '„Als Web-App öffnen“ bleibt an.', image: require('@/assets/images/install/add.webp'), h: 296, alt: 'Fenster „Zum Home-Bildschirm“, „Hinzufügen“ oben rechts ist markiert' };
const SCROLL_LIST: Step = { title: '„Zum Home-Bildschirm“ antippen', text: `Der Eintrag steht weiter unten in der Liste. ${LIST}`, image: require('@/assets/images/install/list-old.webp'), h: 296, alt: 'Teilen-Liste, „Zum Home-Bildschirm“ ist markiert' };

const IPHONE: Record<SafariLayout, Step[]> = {
  '27': [
    { title: 'Drei Striche antippen', text: 'Sie stehen links in der Adressleiste.', image: require('@/assets/images/install/safari-27.webp'), h: 230, alt: 'Safari, die drei Striche links in der Adressleiste sind markiert' },
    { title: '„Teilen“ antippen', image: require('@/assets/images/install/menu-27.webp'), h: 300, alt: 'Menü in Safari, „Teilen“ ist markiert' },
    { title: '„Mehr anzeigen“ antippen', image: require('@/assets/images/install/more-27.webp'), h: 268, alt: 'Teilen-Fenster, „Mehr anzeigen“ rechts ist markiert' },
    { title: '„Zum Home-Bildschirm“ antippen', text: LIST, image: require('@/assets/images/install/list-27.webp'), h: 356, alt: 'Teilen-Liste, „Zum Home-Bildschirm“ ist markiert' },
    ADD,
    DONE,
  ],
  '26': [
    { title: 'Drei Punkte antippen', text: 'Sie stehen rechts neben der Adressleiste.', image: require('@/assets/images/install/safari-26.webp'), h: 230, alt: 'Safari, die drei Punkte rechts neben der Adressleiste sind markiert' },
    { title: '„Teilen“ antippen', image: require('@/assets/images/install/menu-26.webp'), h: 300, alt: 'Menü in Safari, „Teilen“ ist markiert' },
    SCROLL_LIST,
    ADD,
    DONE,
  ],
  old: [
    { title: 'Teilen-Symbol antippen', text: 'Das Quadrat mit dem Pfeil nach oben. Auf dem iPad steht es oben.', image: require('@/assets/images/install/safari-old.webp'), h: 240, alt: 'Safari, das Teilen-Symbol in der unteren Leiste ist markiert' },
    SCROLL_LIST,
    { title: '„Hinzufügen“ antippen', image: require('@/assets/images/install/add-old.webp'), h: 240, alt: 'Fenster „Zum Home-Bildschirm“, „Hinzufügen“ oben rechts ist markiert' },
    DONE,
  ],
};
const ANDROID: Step[] = [
  { title: 'Drei Punkte antippen', text: 'Sie stehen in Chrome rechts neben der Adressleiste.' },
  { title: '„Installieren und Verknüpfung erstellen“ antippen', text: 'In älteren Versionen heißt der Eintrag „Zum Startbildschirm hinzufügen“ oder „App installieren“.' },
  { title: '„Installieren“ antippen', text: 'Danach liegt Gymbuddy bei deinen Apps.' },
];

/** How to put the web app on the home screen, matching the phone it is opened on. */
export default function InstallGuide() {
  const [target] = useState(installTarget);
  const [os, setOs] = useState<'ios' | 'android'>(target.os === 'android' ? 'android' : 'ios');
  const [safari, setSafari] = useState<SafariLayout>(target.safari);
  const install = useInstallPrompt();
  const steps = os === 'ios' ? IPHONE[safari] : ANDROID;

  return (
    <Screen title="Als App aufs Handy" back testID="install-screen">
      <Segmented testIDPrefix="install-os" value={os} onChange={setOs} options={[{ value: 'ios', label: 'iPhone' }, { value: 'android', label: 'Android' }]} />
      {os === 'ios' && (
        <>
          {canInstall() && target.os === 'ios' && <BeforeYouStart inSafari={target.inSafari} />}
          <View style={{ gap: spacing.sm }}>
            <Text variant="small" tone="secondary">
              Deine iOS-Version
            </Text>
            <ChipGroup
              testIDPrefix="install-ios"
              value={safari}
              onChange={(v) => setSafari(v as SafariLayout)}
              options={[
                { value: '27', label: 'iOS 27' },
                { value: '26', label: 'iOS 26' },
                { value: 'old', label: 'Älter oder iPad' },
              ]}
            />
          </View>
        </>
      )}
      {os === 'android' && install && (
        <Card variant="accent">
          <Text variant="bodyMedium">Dein Browser kann das direkt.</Text>
          <Button
            title="Gymbuddy installieren"
            icon="download-outline"
            style={{ marginTop: spacing.md }}
            testID="install-now"
            onPress={async () => {
              if (await install()) setPrefs({ installHidden: true });
            }}
          />
        </Card>
      )}
      {steps.map((s, i) => (
        <StepCard key={`${os}-${safari}-${i}`} step={s} n={i + 1} />
      ))}
      {os === 'ios' && (
        <Text variant="small" tone="muted" align="center">
          Die Bilder sind nachgezeichnet und können leicht abweichen.
        </Text>
      )}
    </Screen>
  );
}

function StepCard({ step, n }: { step: Step; n: number }) {
  return (
    <View testID={`install-step-${n}`} style={{ backgroundColor: colors.surface, borderRadius: radius.xl, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.lg }}>
        <Text variant="number" tone="accent" style={{ width: 18 }}>
          {n}
        </Text>
        <View style={{ flex: 1, paddingTop: 2 }}>
          <Text variant="h3">{step.title}</Text>
          {step.text && (
            <Text variant="small" tone="secondary" style={{ marginTop: 4 }}>
              {step.text}
            </Text>
          )}
        </View>
      </View>
      {step.image && step.h && (
        <View style={{ alignItems: 'center', paddingHorizontal: spacing.lg, backgroundColor: colors.surface2 }}>
          {/* the frame sets the size: on the web an image keeps its pixel height otherwise */}
          <View style={{ width: '100%', maxWidth: 378, aspectRatio: 378 / step.h }}>
            <Image source={step.image} accessibilityLabel={step.alt} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
          </View>
        </View>
      )}
    </View>
  );
}

/** iPhone: the home screen app has its own storage, so the order of account and icon matters. */
function BeforeYouStart({ inSafari }: { inSafari: boolean }) {
  const account = useDB((s) => !!s.accountUserId);
  const onboarded = useDB((s) => !!s.tables.athlete_profiles[s.userId]?.onboarding_completed);
  const invite = useDB((s) => s.prefs.pendingInvite ?? null);
  const [copied, setCopied] = useState(false);

  if (!inSafari)
    return (
      <Card variant="accent" testID="install-safari">
        <Text variant="bodyMedium">Öffne Gymbuddy zuerst in Safari</Text>
        <Text variant="small" tone="secondary" style={{ marginTop: 4 }}>
          Die Schritte gelten für Safari. Kopiere den Link und füge ihn dort ein.
        </Text>
        <Button
          title={copied ? 'Link kopiert' : 'Link kopieren'}
          icon="copy-outline"
          size="sm"
          style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}
          testID="install-copy"
          onPress={() => void copyInvite(inviteUrl(invite)).then(() => setCopied(true), () => undefined)}
        />
      </Card>
    );

  const signup = isBackendConfigured && !account && onboarded;
  const text = account
    ? 'Die App startet leer. Melde dich dort einmal mit deinem Konto an, dann sind Training, Ernährung und Körperdaten wieder da. Kamera-Aufnahmen bleiben in Safari.'
    : invite
      ? 'Erstelle zuerst hier in Safari dein Konto, sonst geht die Einladung verloren. Danach legst du das Icon an und meldest dich in der App an.'
      : !onboarded
        ? 'Leg das Icon am besten jetzt an und richte dein Profil danach in der App ein. Was du in Safari einträgst, kommt dort nicht automatisch an.'
        : isBackendConfigured
          ? 'Die App startet leer. Erstelle vorher ein kostenloses Konto, dann holst du dir deine Daten dort mit der Anmeldung.'
          : 'Die App startet leer. Was du in Safari eingetragen hast, wird nicht übernommen.';
  return (
    <Card variant="accent" testID="install-first">
      <Text variant="bodyMedium">Vorher wichtig</Text>
      <Text variant="small" tone="secondary" style={{ marginTop: 4 }}>
        {text}
      </Text>
      {signup && <Button title="Konto erstellen" size="sm" style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} onPress={() => router.push('/auth?mode=signup')} testID="install-signup" />}
    </Card>
  );
}
