import { apiUrl } from '@/config/auth';

/**
 * Sends a GraphQL request to our API with the user's Auth0 access token.
 * Throws the first GraphQL error's message, so callers can show it directly.
 */
export async function graphql<T>(
  getAccessToken: () => Promise<string>,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const accessToken = await getAccessToken();
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
