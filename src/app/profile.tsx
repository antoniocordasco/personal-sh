import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  type KeyboardTypeOptions,
} from 'react-native';
import { useAuth0 } from 'react-native-auth0';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage, graphql } from '@/lib/api';

// Must match the API's ClothingStyle and Sex enums.
const STYLES = [
  ['CASUAL', 'Casual'],
  ['SMART_CASUAL', 'Smart casual'],
  ['FORMAL', 'Formal'],
  ['STREETWEAR', 'Streetwear'],
  ['SPORTY', 'Sporty'],
  ['MINIMALIST', 'Minimalist'],
  ['CLASSIC', 'Classic'],
  ['BOHEMIAN', 'Bohemian'],
  ['VINTAGE', 'Vintage'],
] as const;

const SEXES = [
  ['FEMALE', 'Female'],
  ['MALE', 'Male'],
  ['OTHER', 'Other'],
] as const;

type ClothingStyle = (typeof STYLES)[number][0];
type Sex = (typeof SEXES)[number][0];

type Profile = {
  styles: ClothingStyle[];
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  age: number | null;
};

const PROFILE_FIELDS = 'styles sex heightCm weightKg age';
const PROFILE_QUERY = `{ me { ${PROFILE_FIELDS} } }`;
const UPDATE_PROFILE = `mutation UpdateProfile($input: ProfileInput!) {
  updateProfile(input: $input) { ${PROFILE_FIELDS} }
}`;

// Same ranges the API enforces — checked here too so mistakes show up before saving.
const NUMBER_FIELDS = {
  age: { label: 'Age', unit: 'years', min: 13, max: 120, integer: true },
  heightCm: { label: 'Height', unit: 'cm', min: 50, max: 250, integer: true },
  weightKg: { label: 'Weight', unit: 'kg', min: 20, max: 300, integer: false },
} as const;
type NumberField = keyof typeof NUMBER_FIELDS;
type NumberText = Record<NumberField, string>;

const toText = (n: number | null) => (n == null ? '' : String(n));

/** Turns the typed text into numbers (empty → null), or returns an error message. */
function parseNumbers(text: NumberText): Pick<Profile, NumberField> | string {
  const result = {} as Pick<Profile, NumberField>;
  for (const field of Object.keys(NUMBER_FIELDS) as NumberField[]) {
    const { label, min, max, integer } = NUMBER_FIELDS[field];
    const raw = text[field].trim().replace(',', '.');
    if (raw === '') {
      result[field] = null;
      continue;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || (integer && !Number.isInteger(value))) {
      return `${label} must be a ${integer ? 'whole ' : ''}number`;
    }
    if (value < min || value > max) return `${label} must be between ${min} and ${max}`;
    result[field] = value;
  }
  return result;
}

export default function ProfileScreen() {
  const { user, getCredentials } = useAuth0();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [loaded, setLoaded] = useState(false);
  const [clothingStyles, setClothingStyles] = useState<ClothingStyle[]>([]);
  const [sex, setSex] = useState<Sex | null>(null);
  const [numbers, setNumbers] = useState<NumberText>({ age: '', heightCm: '', weightKg: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const getAccessToken = async () => (await getCredentials()).accessToken;

  const showProfile = (p: Profile) => {
    setClothingStyles(p.styles);
    setSex(p.sex);
    setNumbers({ age: toText(p.age), heightCm: toText(p.heightCm), weightKg: toText(p.weightKg) });
  };

  // Load the saved profile once someone is logged in.
  const userId = user?.sub;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    graphql<{ me: Profile }>(async () => (await getCredentials()).accessToken, PROFILE_QUERY)
      .then(({ me }) => {
        if (cancelled) return;
        showProfile(me);
        setLoaded(true);
      })
      .catch((e) => {
        if (!cancelled) setMessage({ text: errorMessage(e), isError: true });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, getCredentials]);

  const save = async () => {
    const parsed = parseNumbers(numbers);
    if (typeof parsed === 'string') {
      setMessage({ text: parsed, isError: true });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const { updateProfile } = await graphql<{ updateProfile: Profile }>(
        getAccessToken,
        UPDATE_PROFILE,
        { input: { styles: clothingStyles, sex, ...parsed } },
      );
      showProfile(updateProfile);
      setMessage({ text: 'Profile saved ✓', isError: false });
    } catch (e) {
      setMessage({ text: errorMessage(e), isError: true });
    } finally {
      setSaving(false);
    }
  };

  const contentPadding = {
    paddingTop: Platform.OS === 'web' ? Spacing.six : insets.top + Spacing.four,
    paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
  };

  if (!user) {
    return (
      <ThemedView style={[styles.centered, contentPadding]}>
        <ThemedText type="subtitle">Profile</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centerText}>
          Log in on the Home tab to set up your profile.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, contentPadding]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Your profile</ThemedText>
        <ThemedText themeColor="textSecondary">
          This helps us suggest clothes that suit you. Every field is optional.
        </ThemedText>

        {!loaded && !message ? (
          <ActivityIndicator />
        ) : (
          <>
            <Section title="Clothing style" hint="Pick as many as you like">
              <Chips
                options={STYLES}
                selected={clothingStyles}
                onToggle={(key) =>
                  setClothingStyles((prev) =>
                    prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key],
                  )
                }
              />
            </Section>

            <Section title="Sex">
              <Chips
                options={SEXES}
                selected={sex ? [sex] : []}
                onToggle={(key) => setSex((prev) => (prev === key ? null : key))}
              />
            </Section>

            {(Object.keys(NUMBER_FIELDS) as NumberField[]).map((field) => {
              const { label, unit, integer } = NUMBER_FIELDS[field];
              return (
                <Section key={field} title={label}>
                  <NumberInput
                    value={numbers[field]}
                    unit={unit}
                    keyboardType={integer ? 'number-pad' : 'decimal-pad'}
                    onChangeText={(text) => setNumbers((prev) => ({ ...prev, [field]: text }))}
                  />
                </Section>
              );
            })}

            <Pressable
              onPress={save}
              disabled={saving}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: theme.text, opacity: pressed || saving ? 0.6 : 1 },
              ]}>
              <ThemedText type="smallBold" style={{ color: theme.background }}>
                {saving ? 'Saving…' : 'Save'}
              </ThemedText>
            </Pressable>
          </>
        )}

        {message && (
          <ThemedText
            type="small"
            themeColor={message.isError ? undefined : 'textSecondary'}
            style={[styles.centerText, message.isError && styles.error]}>
            {message.text}
          </ThemedText>
        )}
      </ThemedView>
    </ScrollView>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <ThemedView style={styles.section}>
      <ThemedText type="smallBold">
        {title}
        {hint && (
          <ThemedText type="small" themeColor="textSecondary">
            {'  '}
            {hint}
          </ThemedText>
        )}
      </ThemedText>
      {children}
    </ThemedView>
  );
}

/** A row of pill buttons. `onToggle` decides what tapping does (single or multiple choice). */
function Chips<T extends string>({
  options,
  selected: selectedKeys,
  onToggle,
}: {
  options: readonly (readonly [T, string])[];
  selected: readonly T[];
  onToggle: (key: T) => void;
}) {
  const theme = useTheme();
  return (
    <ThemedView style={styles.chips}>
      {options.map(([key, label]) => {
        const selected = selectedKeys.includes(key);
        return (
          <Pressable
            key={key}
            onPress={() => onToggle(key)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={({ pressed }) => [
              styles.chip,
              {
                borderColor: selected ? theme.text : theme.backgroundSelected,
                backgroundColor: selected ? theme.text : theme.backgroundElement,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <ThemedText type="small" style={{ color: selected ? theme.background : theme.text }}>
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ThemedView>
  );
}

function NumberInput({
  value,
  unit,
  keyboardType,
  onChangeText,
}: {
  value: string;
  unit: string;
  keyboardType: KeyboardTypeOptions;
  onChangeText: (text: string) => void;
}) {
  const theme = useTheme();
  return (
    <ThemedView type="backgroundElement" style={styles.inputRow}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder="—"
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text }]}
        maxLength={6}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {unit}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  container: {
    flexGrow: 1,
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  section: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: Spacing.three,
  },
  saveButton: {
    alignItems: 'center',
    borderRadius: 999,
    paddingVertical: Spacing.three,
    marginTop: Spacing.two,
  },
  error: {
    color: '#d93025',
  },
});
