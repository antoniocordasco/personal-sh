import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth0 } from 'react-native-auth0';

import type { Coords } from '@/hooks/use-today-forecast';
import { errorMessage, graphql } from '@/lib/api';
import type { Occasion } from '@/lib/profile';

export type Outfit = {
  title: string;
  top: string;
  bottom: string;
  footwear: string;
  outerwear: string;
  extras: string;
  reason: string;
};

type TodaySuggestions = {
  date: string;
  status: 'OFF' | 'PENDING' | 'READY' | 'FAILED';
  occasion: Occasion | null;
  outfits: Outfit[];
};

const SUGGESTIONS_QUERY = `query TodaySuggestions($latitude: Float!, $longitude: Float!) {
  todaySuggestions(latitude: $latitude, longitude: $longitude) {
    date status occasion
    outfits { title top bottom footwear outerwear extras reason }
  }
}`;

export type SuggestionsState =
  | { status: 'loading' }
  /** The server is writing them (a minute or two): we ask again every few seconds. */
  | { status: 'pending' }
  | { status: 'off' }
  | { status: 'failed' }
  | { status: 'error'; message: string }
  | { status: 'ready'; outfits: Outfit[] };

const POLL_EVERY_MS = 5000;
// stop asking after this long; the user can tap "Try again"
const GIVE_UP_AFTER_MS = 10 * 60 * 1000;

/** Today's outfit suggestions for the place in `coords` (null until the location is known). */
export function useTodaySuggestions(coords: Coords | null) {
  const { getCredentials } = useAuth0();
  const [state, setState] = useState<SuggestionsState>({ status: 'loading' });
  // bumped to start a fresh load (and stop any polling of an older one)
  const [attempt, setAttempt] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const latitude = coords?.latitude;
  const longitude = coords?.longitude;

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    let cancelled = false;
    const startedAt = Date.now();

    const check = async () => {
      try {
        const { todaySuggestions: result } = await graphql<{ todaySuggestions: TodaySuggestions }>(
          async () => (await getCredentials()).accessToken,
          SUGGESTIONS_QUERY,
          { latitude, longitude },
        );
        if (cancelled) return;
        if (result.status === 'PENDING') {
          setState({ status: 'pending' });
          if (Date.now() - startedAt < GIVE_UP_AFTER_MS) {
            timer.current = setTimeout(check, POLL_EVERY_MS);
          } else {
            setState({ status: 'error', message: 'This is taking longer than usual.' });
          }
        } else if (result.status === 'READY') {
          setState({ status: 'ready', outfits: result.outfits });
        } else {
          setState({ status: result.status === 'OFF' ? 'off' : 'failed' });
        }
      } catch (e) {
        if (!cancelled) setState({ status: 'error', message: errorMessage(e) });
      }
    };

    void check();
    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [latitude, longitude, attempt, getCredentials]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { state, reload };
}
