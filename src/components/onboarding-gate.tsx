import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';

import { Onboarding } from '@/components/onboarding';
import { ThemedView } from '@/components/themed-view';
import { graphql } from '@/lib/api';

/**
 * Shows onboarding instead of the app for a logged-in user who hasn't finished (or skipped) it yet.
 * Logged-out users, and anyone whose status can't be loaded, see the app as normal.
 */
export function OnboardingGate({ children }: { children: ReactNode }) {
  const { user, getCredentials } = useAuth0();
  // Which user the result is for, so a different login re-checks instead of reusing it.
  const [status, setStatus] = useState<{ userId: string; onboarded: boolean } | null>(null);

  const userId = user?.sub;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    graphql<{ me: { onboarded: boolean } }>(
      async () => (await getCredentials()).accessToken,
      '{ me { onboarded } }',
    )
      .then(({ me }) => {
        if (!cancelled) setStatus({ userId, onboarded: me.onboarded });
      })
      .catch((e) => {
        // Don't lock people out of the app if the API can't be reached — ask again next time.
        console.warn('Could not check onboarding status', e);
        if (!cancelled) setStatus({ userId, onboarded: true });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, getCredentials]);

  // The app (and its navigator) always stays mounted underneath — onboarding covers it, the same
  // way the animated splash screen does — so navigation and login redirects keep working.
  let overlay: ReactNode = null;
  if (userId && status?.userId !== userId) {
    overlay = <ActivityIndicator />;
  } else if (userId && status && !status.onboarded) {
    overlay = <Onboarding onDone={() => setStatus({ userId, onboarded: true })} />;
  }

  return (
    <>
      {children}
      {overlay && <ThemedView style={styles.overlay}>{overlay}</ThemedView>}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    zIndex: 999, // above the app, below the splash screen (1000)
  },
});
