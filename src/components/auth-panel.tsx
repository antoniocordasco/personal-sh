import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { apiUrl, auth0Config } from '@/config/auth';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Me = { id: string; email: string | null; name: string | null };

export function AuthPanel() {
  const { authorize, clearSession, getCredentials, user, isLoading, error } = useAuth0();
  const theme = useTheme();
  const [me, setMe] = useState<Me | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const login = async () => {
    try {
      await authorize(
        { audience: auth0Config.audience, scope: auth0Config.scope },
        { customScheme: auth0Config.customScheme },
      );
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

  // Calls the GraphQL API's `me` query with the Auth0 access token.
  const fetchMe = async () => {
    setBusy(true);
    setApiError(null);
    try {
      const { accessToken } = await getCredentials();
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ query: '{ me { id email name } }' }),
      });
      const json = await res.json();
      if (json.errors?.length) throw new Error(json.errors[0].message);
      setMe(json.data.me);
    } catch (e) {
      setApiError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <ActivityIndicator />;

  return (
    <ThemedView type="backgroundElement" style={styles.panel}>
      {user ? (
        <>
          <ThemedText type="smallBold">Logged in as {user.name ?? user.email}</ThemedText>

          <Button label={busy ? 'Calling API…' : 'Call API (me)'} onPress={fetchMe} color={theme.text} />
          {me && (
            <ThemedText type="small" style={styles.center}>
              API says you are {me.email ?? me.name}
              {'\n'}
              <ThemedText type="code">{me.id}</ThemedText>
            </ThemedText>
          )}
          {apiError && <ThemedText type="small">API error: {apiError}</ThemedText>}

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
