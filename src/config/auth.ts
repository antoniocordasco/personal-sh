// Auth0 settings. None of these are secret — they ship inside the app anyway.
export const auth0Config = {
  domain: 'dev-7ast8qbtz4gdahe5.uk.auth0.com',
  clientId: 'sUmROau8PDty1xY0cmidYfL3P6ySbSFj',
  // Must match the API identifier in Auth0 (Applications → APIs).
  audience: 'https://personal-sh-api',
  // Must match "customScheme" in app.json and the Allowed Callback/Logout URLs in Auth0.
  // (The default scheme is built from the package name, which contains "_" — not valid in a URL scheme.)
  customScheme: 'personalsh.auth0',
  scope: 'openid profile email offline_access',
};

// GraphQL API on the home server, reachable from anywhere over HTTPS through Tailscale Funnel.
// Set EXPO_PUBLIC_API_URL in .env to override (e.g. http://192.168.1.108:4000/ for the LAN address).
export const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'https://kitchenserver.tail0f7018.ts.net/';
