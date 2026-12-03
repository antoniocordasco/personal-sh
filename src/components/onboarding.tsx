import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, ProfileFields, type ProfileFieldName } from '@/components/profile-fields';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage, graphql } from '@/lib/api';
import { EMPTY_FORM, formToInput, NUMBER_FIELD_KEYS, type ProfileForm } from '@/lib/profile';

const COMPLETE_ONBOARDING = `mutation CompleteOnboarding($input: ProfileInput!) {
  completeOnboarding(input: $input) { onboarded }
}`;

// One question (or group) per step. The fields are the same ones the Profile page shows.
const STEPS: { title: string; text: string; fields: readonly ProfileFieldName[] }[] = [
  {
    title: 'Welcome!',
    text: "Tell us a little about you so we can suggest outfits you'll love. What's your style?",
    fields: ['styles'],
  },
  {
    title: 'About you',
    text: 'This helps us suggest clothes that suit you.',
    fields: ['sex', 'dateOfBirth'],
  },
  {
    title: 'Your measurements',
    text: 'Used to recommend sizes and fits. Fill in either or both.',
    fields: NUMBER_FIELD_KEYS,
  },
  {
    title: 'Work or leisure?',
    text: 'Is each day a work day or a leisure day? Your outfit suggestions will match. Turn off days you don’t need suggestions for.',
    fields: ['schedule'],
  },
];

/**
 * Shown once after the first login. Every question is optional, "Skip" finishes straight away,
 * and all answers can be changed later on the Profile tab.
 */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { getCredentials } = useAuth0();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLast = step === STEPS.length - 1;
  const { title, text, fields } = STEPS[step];

  /** Saves whatever has been answered so far and marks onboarding as done. */
  const finish = async () => {
    const input = formToInput(form);
    if (typeof input === 'string') {
      setError(input);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await graphql(async () => (await getCredentials()).accessToken, COMPLETE_ONBOARDING, {
        input,
      });
      onDone();
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  const next = () => {
    setError(null);
    if (isLast) void finish();
    else setStep(step + 1);
  };

  const back = () => {
    setError(null);
    setStep(step - 1);
  };

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Platform.OS === 'web' ? Spacing.six : insets.top + Spacing.three,
          paddingBottom: insets.bottom + Spacing.four,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.topBar}>
          <ThemedText type="small" themeColor="textSecondary">
            Step {step + 1} of {STEPS.length}
          </ThemedText>
          <Pressable
            onPress={() => void finish()}
            disabled={saving}
            accessibilityRole="button"
            hitSlop={Spacing.two}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Skip
            </ThemedText>
          </Pressable>
        </ThemedView>

        <ThemedView style={styles.progressTrack} type="backgroundElement">
          <ThemedView
            style={[
              styles.progressFill,
              { width: `${((step + 1) / STEPS.length) * 100}%`, backgroundColor: theme.text },
            ]}
          />
        </ThemedView>

        <ThemedView style={styles.intro}>
          <ThemedText type="subtitle">{title}</ThemedText>
          <ThemedText themeColor="textSecondary">{text}</ThemedText>
        </ThemedView>

        <ProfileFields form={form} onChange={setForm} fields={fields} />

        {error && (
          <ThemedText type="small" style={[styles.centerText, styles.error]}>
            {error}
          </ThemedText>
        )}

        <PrimaryButton
          label={saving ? 'Saving…' : isLast ? 'Finish' : 'Next'}
          onPress={next}
          disabled={saving}
        />
        {step > 0 && (
          <Pressable
            onPress={back}
            disabled={saving}
            accessibilityRole="button"
            style={styles.backButton}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Back
            </ThemedText>
          </Pressable>
        )}

        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          You can change any of this later on the Profile tab.
        </ThemedText>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  container: {
    flexGrow: 1,
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  intro: {
    gap: Spacing.two,
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
  error: {
    color: '#d93025',
  },
});
