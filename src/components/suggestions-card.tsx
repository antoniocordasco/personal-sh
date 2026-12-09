import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SmallButton } from '@/components/today-card';
import { Spacing } from '@/constants/theme';
import {
  useTodaySuggestions,
  type Outfit,
  type TodaySuggestions,
} from '@/hooks/use-today-suggestions';

/** Today's outfit suggestions, written overnight by the server. */
export function SuggestionsCard() {
  const { state, reload } = useTodaySuggestions();

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold">Your outfits for today</ThemedText>

      {state.status === 'loading' && <ActivityIndicator />}

      {state.status === 'error' && (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Couldn&apos;t get today&apos;s outfits: {state.message}
          </ThemedText>
          <SmallButton label="Try again" onPress={reload} />
        </>
      )}

      {state.status === 'loaded' && <Result result={state.result} />}
    </ThemedView>
  );
}

function Message({ children }: { children: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {children}
    </ThemedText>
  );
}

function Result({ result }: { result: TodaySuggestions }) {
  switch (result.status) {
    case 'READY':
      return result.outfits.map((outfit, i) => (
        <OutfitView key={i} index={i + 1} outfit={outfit} />
      ));
    case 'PENDING':
      return (
        <ThemedView type="backgroundElement" style={styles.row}>
          <ActivityIndicator />
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            Today&apos;s outfits are being put together right now. They&apos;ll appear here in a few
            minutes.
          </ThemedText>
        </ThemedView>
      );
    case 'OFF':
      return (
        <Message>
          Today is a day off in your schedule, so there are no suggestions. You can change this on
          your Profile.
        </Message>
      );
    case 'NONE':
      return (
        <Message>
          Your outfits are prepared just after midnight each day, for the weather where you last
          opened the app. Check back tomorrow morning.
        </Message>
      );
    case 'FAILED':
      return (
        <Message>
          Something went wrong preparing today&apos;s outfits. They&apos;ll be ready again tomorrow.
        </Message>
      );
  }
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
