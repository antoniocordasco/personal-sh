import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { useAuth0 } from 'react-native-auth0';

import { errorMessage, graphql } from '@/lib/api';

/** Today's forecast from the API (Open-Meteo), summarised for the whole day. */
export type Forecast = {
  date: string;
  conditions: string;
  weatherCode: number;
  temperatureMinC: number;
  temperatureMaxC: number;
  feelsLikeMinC: number;
  feelsLikeMaxC: number;
  precipitationChance: number | null;
  windSpeedMaxKmh: number;
};

const FORECAST_QUERY = `query TodayForecast($latitude: Float!, $longitude: Float!) {
  todayForecast(latitude: $latitude, longitude: $longitude) {
    date conditions weatherCode temperatureMinC temperatureMaxC feelsLikeMinC feelsLikeMaxC
    precipitationChance windSpeedMaxKmh
  }
}`;

const LOCATION_MUTATION = `mutation UpdateLocation($latitude: Float!, $longitude: Float!) {
  updateLocation(latitude: $latitude, longitude: $longitude)
}`;

export type ForecastState =
  | { status: 'loading' }
  /** We haven't asked for location permission yet: explain why before the system prompt. */
  | { status: 'needs-permission' }
  /** Permission refused. If it can't be asked again, the user has to allow it in Settings. */
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'error'; message: string }
  | { status: 'ready'; forecast: Forecast };

// A location from the last hour is fine for a daily forecast, and much faster than a fresh fix.
const LAST_KNOWN_MAX_AGE_MS = 60 * 60 * 1000;

async function currentPosition(): Promise<Location.LocationObjectCoords> {
  const recent = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
  if (recent) return recent.coords;
  // Low accuracy (about 1–3 km) is plenty for weather, and quicker and kinder to the battery.
  const fresh = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  return fresh.coords;
}

/**
 * Today's weather where the phone is. Loads automatically once location permission is granted;
 * `requestPermission` shows the system prompt (call it from a button, after explaining why).
 */
export function useTodayForecast() {
  const { user, getCredentials } = useAuth0();
  const [state, setState] = useState<ForecastState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const { latitude, longitude } = await currentPosition();
      // the server keeps the last known location for tomorrow's 00:01 outfit suggestions
      void graphql(async () => (await getCredentials()).accessToken, LOCATION_MUTATION, {
        latitude,
        longitude,
      }).catch((e) => console.warn('Could not save the location', e));
      const { todayForecast } = await graphql<{ todayForecast: Forecast }>(
        async () => (await getCredentials()).accessToken,
        FORECAST_QUERY,
        { latitude, longitude },
      );
      setState({ status: 'ready', forecast: todayForecast });
    } catch (e) {
      setState({ status: 'error', message: errorMessage(e) });
    }
  }, [getCredentials]);

  /** Applies a permission result: loads the forecast if granted. */
  const handlePermission = useCallback(
    (permission: Location.LocationPermissionResponse) => {
      if (permission.granted) void load();
      else if (permission.status === Location.PermissionStatus.UNDETERMINED) {
        setState({ status: 'needs-permission' });
      } else setState({ status: 'denied', canAskAgain: permission.canAskAgain });
    },
    [load],
  );

  // On login (or app start with a saved session), check, without prompting, whether we may use
  // the location.
  const userId = user?.sub;
  useEffect(() => {
    if (!userId) return;
    Location.getForegroundPermissionsAsync().then(handlePermission, (e) =>
      setState({ status: 'error', message: errorMessage(e) }),
    );
  }, [userId, handlePermission]);

  const requestPermission = useCallback(async () => {
    try {
      handlePermission(await Location.requestForegroundPermissionsAsync());
    } catch (e) {
      setState({ status: 'error', message: errorMessage(e) });
    }
  }, [handlePermission]);

  return { state, requestPermission, reload: load };
}
