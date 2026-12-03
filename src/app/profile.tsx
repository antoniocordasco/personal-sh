import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, ProfileFields, type ProfileFieldName } from '@/components/profile-fields';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage, graphql } from '@/lib/api';
import {
  EMPTY_FORM,
  formFromProfile,
  formToInput,
  NUMBER_FIELD_KEYS,
  PROFILE_FIELDS,
  type Profile,
} from '@/lib/profile';

const PROFILE_QUERY = `{ me { ${PROFILE_FIELDS} } }`;
const UPDATE_PROFILE = `mutation UpdateProfile($input: ProfileInput!) {
  updateProfile(input: $input) { ${PROFILE_FIELDS} }
}`;

const ALL_FIELDS: readonly ProfileFieldName[] = [
  'styles',
  'sex',
  'dateOfBirth',
  ...NUMBER_FIELD_KEYS,
  'schedule',
];

export default function ProfileScreen() {
  const { user, getCredentials } = useAuth0();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const getAccessToken = async () => (await getCredentials()).accessToken;

  // Load the saved profile once someone is logged in.
  const userId = user?.sub;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    graphql<{ me: Profile }>(async () => (await getCredentials()).accessToken, PROFILE_QUERY)
      .then(({ me }) => {
        if (cancelled) return;
        setForm(formFromProfile(me));
        setLoaded(true);
      })
      .catch((e) => {
        if (!cancelled) setMessage({ text: errorMessage(e), isError: true });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, getCredentials]);

  const save = async () => {
    const input = formToInput(form);
    if (typeof input === 'string') {
      setMessage({ text: input, isError: true });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const { updateProfile } = await graphql<{ updateProfile: Profile }>(
        getAccessToken,
        UPDATE_PROFILE,
        { input },
      );
      setForm(formFromProfile(updateProfile));
      setMessage({ text: 'Profile saved ✓', isError: false });
    } catch (e) {
      setMessage({ text: errorMessage(e), isError: true });
    } finally {
      setSaving(false);
    }
  };

  const contentPadding = {
    paddingTop: Platform.OS === 'web' ? Spacing.six : insets.top + Spacing.four,
    paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
  };

  if (!user) {
    return (
      <ThemedView style={[styles.centered, contentPadding]}>
        <ThemedText type="subtitle">Profile</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centerText}>
          Log in on the Home tab to set up your profile.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, contentPadding]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Your profile</ThemedText>
        <ThemedText themeColor="textSecondary">
          This helps us suggest clothes that suit you. Every field is optional.
        </ThemedText>

        {!loaded && !message ? (
          <ActivityIndicator />
        ) : (
          <>
            <ProfileFields form={form} onChange={setForm} fields={ALL_FIELDS} />
            <PrimaryButton label={saving ? 'Saving…' : 'Save'} onPress={save} disabled={saving} />
          </>
        )}

        {message && (
          <ThemedText
            type="small"
            themeColor={message.isError ? undefined : 'textSecondary'}
            style={[styles.centerText, message.isError && styles.error]}>
            {message.text}
          </ThemedText>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  container: {
    flexGrow: 1,
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  error: {
    color: '#d93025',
  },
});
