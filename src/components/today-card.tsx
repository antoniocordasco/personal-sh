import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';

import { ExternalLink } from '@/components/external-link';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Forecast, TodayForecast } from '@/hooks/use-today-forecast';
import { graphql } from '@/lib/api';
import { OCCASIONS, WEEKDAYS, type Schedule } from '@/lib/profile';

const SCHEDULE_QUERY = `{ me { schedule { ${WEEKDAYS.map(([day]) => day).join(' ')} } } }`;

/** Today's day of the week as a schedule key (JavaScript's getDay() starts on Sunday). */
const todayKey = () => WEEKDAYS[(new Date().getDay() + 6) % 7][0];

/**
 * "Today": what kind of day it is (from the schedule) and the weather where the phone is.
 * The forecast comes from the screen, which shares it with the outfit suggestions.
 */
export function TodayCard({ forecast }: { forecast: TodayForecast }) {
  const { getCredentials } = useAuth0();
  const { state, requestPermission, reload } = forecast;
  const [schedule, setSchedule] = useState<Schedule | null>(null);

  useEffect(() => {
    let cancelled = false;
    graphql<{ me: { schedule: Schedule } }>(
      async () => (await getCredentials()).accessToken,
      SCHEDULE_QUERY,
    )
      .then(({ me }) => !cancelled && setSchedule(me.schedule))
      .catch((e) => console.warn('Could not load the schedule', e));
    return () => {
      cancelled = true;
    };
  }, [getCredentials]);

  const occasion = schedule ? schedule[todayKey()] : undefined;
  const dayType =
    occasion === undefined
      ? null
      : occasion === null
        ? 'Day off'
        : `${OCCASIONS.find(([key]) => key === occasion)![1]} day`;

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold">
        Today
        {dayType && (
          <ThemedText type="small" themeColor="textSecondary">{`  ·  ${dayType}`}</ThemedText>
        )}
      </ThemedText>

      {state.status === 'loading' && <ActivityIndicator />}

      {state.status === 'ready' && <Weather forecast={state.forecast} />}

      {state.status === 'needs-permission' && (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            We use your location to check today&apos;s weather, so your outfits suit it. It&apos;s
            only used for the forecast and isn&apos;t saved.
          </ThemedText>
          <SmallButton label="Show today's weather" onPress={requestPermission} />
        </>
      )}

      {state.status === 'denied' && (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Allow location access to see today&apos;s weather.
            {!state.canAskAgain && Platform.OS === 'web' && ' You can turn it on in your browser.'}
          </ThemedText>
          {state.canAskAgain ? (
            <SmallButton label="Allow location" onPress={requestPermission} />
          ) : (
            Platform.OS !== 'web' && (
              <SmallButton label="Open Settings" onPress={() => void Linking.openSettings()} />
            )
          )}
        </>
      )}

      {state.status === 'error' && (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Couldn&apos;t get today&apos;s weather: {state.message}
          </ThemedText>
          <SmallButton label="Try again" onPress={() => void reload()} />
        </>
      )}
    </ThemedView>
  );
}

const deg = (c: number) => `${Math.round(c)}°`;

function Weather({ forecast: f }: { forecast: Forecast }) {
  const details = [
    `Feels like ${deg(f.feelsLikeMinC)} to ${deg(f.feelsLikeMaxC)}`,
    f.precipitationChance !== null && `${f.precipitationChance}% chance of rain`,
    `Wind up to ${Math.round(f.windSpeedMaxKmh)} km/h`,
  ].filter(Boolean);

  return (
    <>
      <ThemedText type="subtitle">
        {deg(f.temperatureMinC)} – {deg(f.temperatureMaxC)}
      </ThemedText>
      <ThemedText>{f.conditions}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {details.join('  ·  ')}
      </ThemedText>
      {/* Open-Meteo's licence (CC BY 4.0) requires this credit */}
      <ExternalLink href="https://open-meteo.com/">
        <ThemedText type="small" themeColor="textSecondary" style={styles.credit}>
          Weather data by Open-Meteo.com
        </ThemedText>
      </ExternalLink>
    </>
  );
}

export function SmallButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { borderColor: theme.text, opacity: pressed ? 0.6 : 1 },
      ]}>
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.four,
  },
  button: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginTop: Spacing.one,
  },
  credit: {
    textDecorationLine: 'underline',
  },
});
