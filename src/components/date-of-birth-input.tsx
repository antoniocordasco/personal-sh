import { StyleSheet } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type DateOfBirthInputProps = {
  /** YYYY-MM-DD, or null if not set */
  value: string | null;
  onChange: (value: string | null) => void;
  /** Earliest and latest selectable dates, YYYY-MM-DD */
  min: string;
  max: string;
};

/**
 * Web (and the default): the browser's own date input, which already uses YYYY-MM-DD.
 * iOS and Android use native pickers: see the .ios.tsx and .android.tsx files.
 */
export function DateOfBirthInput({ value, onChange, min, max }: DateOfBirthInputProps) {
  const theme = useTheme();
  return (
    <ThemedView type="backgroundElement" style={styles.row}>
      <input
        type="date"
        aria-label="Date of birth"
        value={value ?? ''}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value || null)}
        style={{
          flex: 1,
          font: 'inherit',
          fontSize: 16,
          color: theme.text,
          colorScheme: theme.background === '#000000' ? 'dark' : 'light',
          background: 'transparent',
          border: 'none',
          outline: 'none',
          padding: `${Spacing.three}px 0`,
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
});
