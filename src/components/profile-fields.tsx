import { Pressable, StyleSheet, TextInput, type KeyboardTypeOptions } from 'react-native';

import { DateOfBirthInput } from '@/components/date-of-birth-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  dateOfBirthLimits,
  NUMBER_FIELDS,
  OCCASIONS,
  SEXES,
  STYLES,
  WEEKDAYS,
  type NumberField,
  type ProfileForm,
} from '@/lib/profile';

export type ProfileFieldName = 'styles' | 'sex' | 'dateOfBirth' | 'schedule' | NumberField;

// The schedule's choices for each day: an occasion, or "Off" (stored as null).
const DAY_OPTIONS = [...OCCASIONS, ['OFF', 'Off']] as const;

/**
 * The profile questions, used by both the Profile page (all fields) and onboarding (a few per step).
 * Renders the requested fields, in the order given.
 */
export function ProfileFields({
  form,
  onChange,
  fields,
}: {
  form: ProfileForm;
  onChange: (update: (prev: ProfileForm) => ProfileForm) => void;
  fields: readonly ProfileFieldName[];
}) {
  return fields.map((field) => {
    if (field === 'styles') {
      return (
        <Section key={field} title="Clothing style" hint="Pick as many as you like">
          <Chips
            options={STYLES}
            selected={form.styles}
            onToggle={(key) =>
              onChange((prev) => ({
                ...prev,
                styles: prev.styles.includes(key)
                  ? prev.styles.filter((s) => s !== key)
                  : [...prev.styles, key],
              }))
            }
          />
        </Section>
      );
    }
    if (field === 'sex') {
      return (
        <Section key={field} title="Sex">
          <Chips
            options={SEXES}
            selected={form.sex ? [form.sex] : []}
            onToggle={(key) =>
              onChange((prev) => ({ ...prev, sex: prev.sex === key ? null : key }))
            }
          />
        </Section>
      );
    }
    if (field === 'dateOfBirth') {
      return (
        <Section key={field} title="Date of birth">
          <DateOfBirthInput
            value={form.dateOfBirth}
            onChange={(dateOfBirth) => onChange((prev) => ({ ...prev, dateOfBirth }))}
            {...dateOfBirthLimits()}
          />
        </Section>
      );
    }
    if (field === 'schedule') {
      return (
        <Section key={field} title="Your week" hint="Off = no suggestions that day">
          <ThemedView style={styles.week}>
            {WEEKDAYS.map(([day, label]) => (
              <ThemedView key={day} style={styles.day}>
                <ThemedText type="small" style={styles.dayLabel}>
                  {label}
                </ThemedText>
                <Chips
                  options={DAY_OPTIONS}
                  selected={[form.schedule[day] ?? 'OFF']}
                  onToggle={(key) =>
                    onChange((prev) => ({
                      ...prev,
                      schedule: { ...prev.schedule, [day]: key === 'OFF' ? null : key },
                    }))
                  }
                />
              </ThemedView>
            ))}
          </ThemedView>
        </Section>
      );
    }
    const { label, unit, integer } = NUMBER_FIELDS[field];
    return (
      <Section key={field} title={label}>
        <NumberInput
          value={form.numbers[field]}
          unit={unit}
          keyboardType={integer ? 'number-pad' : 'decimal-pad'}
          onChangeText={(text) =>
            onChange((prev) => ({ ...prev, numbers: { ...prev.numbers, [field]: text } }))
          }
        />
      </Section>
    );
  });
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

/** The full-width primary button used for Save / Next / Finish. */
export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: theme.text, opacity: pressed || disabled ? 0.6 : 1 },
      ]}>
      <ThemedText type="smallBold" style={{ color: theme.background }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  week: {
    gap: Spacing.two,
  },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  dayLabel: {
    width: 36,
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
  primaryButton: {
    alignItems: 'center',
    borderRadius: 999,
    paddingVertical: Spacing.three,
    marginTop: Spacing.two,
  },
});
