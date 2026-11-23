import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { apiUrl, auth0Config } from '@/config/auth';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The logged-in user's record from our own database (the API's `me` query). */
type Me = {
  id: string;
  auth0Id: string;
  email: string | null;
  name: string | null;
  createdAt: string;
};

const ME_QUERY = '{ me { id auth0Id email name createdAt } }';

/**
 * Calls the GraphQL API's `me` query with the Auth0 access token.
 * The API creates the user's database row the first time this is called.
 */
async function requestMe(getAccessToken: () => Promise<string>): Promise<Me> {
  const accessToken = await getAccessToken();
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ query: ME_QUERY }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data.me as Me;
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function AuthPanel() {
  const { authorize, clearSession, getCredentials, user, isLoading, error } = useAuth0();
  const theme = useTheme();
  const [me, setMe] = useState<Me | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const getAccessToken = async () => (await getCredentials()).accessToken;

  // As soon as someone is logged in — right after login, or when the app opens with a saved
  // session — load their record from the API. This is what creates their row on first login.
  const userId = user?.sub;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    requestMe(async () => (await getCredentials()).accessToken)
      .then((result) => {
        if (cancelled) return;
        setMe(result);
        setApiError(null);
      })
      .catch((e) => {
        if (!cancelled) setApiError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [userId, getCredentials]);

  const login = async () => {
    try {
      await authorize(
        { audience: auth0Config.audience, scope: auth0Config.scope },
        { customScheme: auth0Config.customScheme },
      );
      // the effect above loads `me` once `user` is set
    } catch (e) {
      console.warn('Login failed', e);
    }
  };

  const logout = async () => {
    try {
      await clearSession({}, { customScheme: auth0Config.customScheme });
      setMe(null);
      setApiError(null);
    } catch (e) {
      console.warn('Logout failed', e);
    }
  };

  const refresh = async () => {
    setBusy(true);
    try {
      setMe(await requestMe(getAccessToken));
      setApiError(null);
    } catch (e) {
      setApiError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <ActivityIndicator />;

  return (
    <ThemedView type="backgroundElement" style={styles.panel}>
      {user ? (
        <>
          <ThemedText type="smallBold">Logged in as {me?.name ?? user.name ?? user.email}</ThemedText>

          {me ? (
            <ThemedText type="small" style={styles.center}>
              {me.email}
              {'\n'}
              User #{me.id} · member since {new Date(me.createdAt).toLocaleDateString()}
            </ThemedText>
          ) : (
            !apiError && <ActivityIndicator />
          )}
          {apiError && <ThemedText type="small">API error: {apiError}</ThemedText>}

          <Button label={busy ? 'Refreshing…' : 'Refresh'} onPress={refresh} color={theme.text} />
          <Button label="Log out" onPress={logout} color={theme.text} />
        </>
      ) : (
        <Button label="Log in" onPress={login} color={theme.text} />
      )}
      {error && <ThemedText type="small">Auth error: {error.message}</ThemedText>}
    </ThemedView>
  );
}

function Button({ label, onPress, color }: { label: string; onPress: () => void; color: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, { borderColor: color, opacity: pressed ? 0.6 : 1 }]}>
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Spacing.four,
  },
  button: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
});
