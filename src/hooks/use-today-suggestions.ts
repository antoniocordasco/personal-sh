import { useCallback, useEffect, useState } from 'react';
import { useAuth0 } from 'react-native-auth0';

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

export type TodaySuggestions = {
  date: string;
  status: 'OFF' | 'NONE' | 'PENDING' | 'READY' | 'FAILED';
  occasion: Occasion | null;
  outfits: Outfit[];
};

const SUGGESTIONS_QUERY = `{
  todaySuggestions {
    date status occasion
    outfits { title top bottom footwear outerwear extras reason }
  }
}`;

export type SuggestionsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; result: TodaySuggestions };

// While the overnight job is writing them (only if the app is opened just after midnight).
const POLL_WHILE_PENDING_MS = 30_000;

/** Today's outfit suggestions, written by the server's 00:01 job. */
export function useTodaySuggestions() {
  const { getCredentials } = useAuth0();
  const [state, setState] = useState<SuggestionsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      try {
        const { todaySuggestions: result } = await graphql<{ todaySuggestions: TodaySuggestions }>(
          async () => (await getCredentials()).accessToken,
          SUGGESTIONS_QUERY,
        );
        if (cancelled) return;
        setState({ status: 'loaded', result });
        if (result.status === 'PENDING') timer = setTimeout(check, POLL_WHILE_PENDING_MS);
      } catch (e) {
        if (!cancelled) setState({ status: 'error', message: errorMessage(e) });
      }
    };

    void check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [attempt, getCredentials]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { state, reload };
}
