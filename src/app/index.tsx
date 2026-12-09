import { Image } from 'expo-image';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { useAuth0 } from 'react-native-auth0';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthPanel } from '@/components/auth-panel';
import { SuggestionsCard } from '@/components/suggestions-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TodayCard } from '@/components/today-card';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  const { user } = useAuth0();
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <ThemedView style={[styles.heroSection, user && styles.heroCompact]}>
            <Image
              source={require('@/assets/images/tote-bag.png')}
              style={styles.toteBag}
              contentFit="contain"
            />
            <ThemedText type="title" style={styles.title}>
              Welcome to your Personal Stylist
            </ThemedText>
            {!user && (
              <ThemedText style={styles.lorem}>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
              </ThemedText>
            )}
          </ThemedView>

          {user && <TodayCard />}
          {user && <SuggestionsCard />}

          <AuthPanel />

          {Platform.OS === 'web' && <WebBadge />}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  toteBag: {
    width: 100,
    height: 100,
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  // when logged in, the cards below need the room
  heroCompact: {
    flex: 0,
    paddingTop: Spacing.four,
    gap: Spacing.two,
  },
  title: {
    textAlign: 'center',
  },
  lorem: {
    textAlign: 'center',
  },
});
