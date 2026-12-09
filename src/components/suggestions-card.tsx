import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SmallButton } from '@/components/today-card';
import { Spacing } from '@/constants/theme';
import type { Coords } from '@/hooks/use-today-forecast';
import { useTodaySuggestions, type Outfit } from '@/hooks/use-today-suggestions';

/** Today's outfit suggestions. Shown once the forecast (and so the location) is known. */
export function SuggestionsCard({ coords }: { coords: Coords }) {
  const { state, reload } = useTodaySuggestions(coords);

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold">Your outfits for today</ThemedText>

      {state.status === 'loading' && <ActivityIndicator />}

      {state.status === 'pending' && (
        <ThemedView type="backgroundElement" style={styles.row}>
          <ActivityIndicator />
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            Putting today&apos;s outfits together. This takes a minute or two, and they&apos;ll stay
            here for the rest of the day.
          </ThemedText>
        </ThemedView>
      )}

      {state.status === 'off' && (
        <ThemedText type="small" themeColor="textSecondary">
          Today is a day off in your schedule, so there are no suggestions. You can change this on
          your Profile.
        </ThemedText>
      )}

      {(state.status === 'failed' || state.status === 'error') && (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {state.status === 'error'
              ? `Couldn't get today's outfits: ${state.message}`
              : "Today's outfits couldn't be put together. Try again in a few minutes."}
          </ThemedText>
          <SmallButton label="Try again" onPress={reload} />
        </>
      )}

      {state.status === 'ready' &&
        state.outfits.map((outfit, i) => <OutfitView key={i} index={i + 1} outfit={outfit} />)}
    </ThemedView>
  );
}

const isNone = (value: string) => !value || value.trim().toLowerCase() === 'none';

function OutfitView({ index, outfit }: { index: number; outfit: Outfit }) {
  const items: [string, string][] = [
    ['Top', outfit.top],
    ['Bottom', outfit.bottom],
    ['Shoes', outfit.footwear],
    ['Outerwear', outfit.outerwear],
    ['Extras', outfit.extras],
  ];
  return (
    <ThemedView type="backgroundElement" style={styles.outfit}>
      <ThemedText type="default" style={styles.title}>
        {index}. {outfit.title}
      </ThemedText>
      {items
        .filter(([, value]) => !isNone(value))
        .map(([label, value]) => (
          <ThemedText key={label} type="small">
            <ThemedText type="smallBold">{label}: </ThemedText>
            {value}
          </ThemedText>
        ))}
      {outfit.reason ? (
        <ThemedText type="small" themeColor="textSecondary">
          {outfit.reason}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  outfit: {
    gap: Spacing.one,
  },
  title: {
    fontWeight: '600',
  },
});
