import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import { Auth0Provider } from 'react-native-auth0';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { OnboardingGate } from '@/components/onboarding-gate';
import { auth0Config } from '@/config/auth';

// keep the splash screen up until AnimatedSplashOverlay hides it; failing (e.g. already hidden) is harmless
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <Auth0Provider domain={auth0Config.domain} clientId={auth0Config.clientId}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <OnboardingGate>
          <AppTabs />
        </OnboardingGate>
      </ThemeProvider>
    </Auth0Provider>
  );
}
