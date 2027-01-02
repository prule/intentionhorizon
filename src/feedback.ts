// Feedback goes to one Google Form that every app shares.
const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSeps5i99iOC_4nUHMjV1UN_5wZwYiBmNUn2GZkFKftdfCaUJw/formResponse';
const FIELDS = {
  app: 'entry.1110684748',
  version: 'entry.453646121',
  build: 'entry.728029446',
  message: 'entry.1447915239',
  email: 'entry.1551617301',
};
const TIMEOUT_MS = 10_000;

/**
 * Send the user's message to the developer. Rejects when it could not be sent.
 * Google's reply can't be read from another site, so a refused message looks sent.
 */
export async function sendFeedback(
  message: string,
  email: string,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const body = new URLSearchParams({
    [FIELDS.app]: 'Intention Horizon',
    [FIELDS.version]: __APP_VERSION__,
    [FIELDS.build]: __GIT_SHA__,
    [FIELDS.message]: message,
  });
  if (email) body.set(FIELDS.email, email);
  await fetchFn(FORM_URL, {
    method: 'POST',
    mode: 'no-cors',
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}
