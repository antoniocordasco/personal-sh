import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDateOfBirth } from '@/lib/profile';

/**
 * The tappable row that shows the chosen date (or a placeholder) and opens the native picker,
 * with a "Clear" link once a date is set. Used by the iOS and Android date of birth inputs.
 */
export function DateFieldRow({
  value,
  placeholder,
  onPress,
  onClear,
}: {
  value: string | null;
  placeholder: string;
  onPress: () => void;
  onClear: () => void;
}) {
  const theme = useTheme();
  return (
    <ThemedView type="backgroundElement" style={styles.row}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={value ? `Date of birth, ${formatDateOfBirth(value)}` : placeholder}
        style={({ pressed }) => [styles.value, { opacity: pressed ? 0.6 : 1 }]}>
        <ThemedText style={{ color: value ? theme.text : theme.textSecondary }}>
          {value ? formatDateOfBirth(value) : placeholder}
        </ThemedText>
      </Pressable>
      {value && (
        <Pressable onPress={onClear} accessibilityRole="button" hitSlop={Spacing.two}>
          <ThemedText type="small" themeColor="textSecondary">
            Clear
          </ThemedText>
        </Pressable>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  value: {
    flex: 1,
    paddingVertical: Spacing.three,
  },
});
