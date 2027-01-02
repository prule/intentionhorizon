import { describe, it, expect, vi } from 'vitest';
import { sendFeedback } from './feedback';

const post = () => vi.fn<typeof fetch>(async () => new Response());
const sent = (fetchFn: ReturnType<typeof post>) =>
  Object.fromEntries(fetchFn.mock.calls[0][1]!.body as URLSearchParams);

describe('sendFeedback', () => {
  it('sends the message and email with the app, version and build, and nothing else', async () => {
    const fetchFn = post();
    await sendFeedback('Love it', 'me@example.com', fetchFn);
    expect(sent(fetchFn)).toEqual({
      'entry.1110684748': 'Intention Horizon',
      'entry.453646121': __APP_VERSION__,
      'entry.728029446': __GIT_SHA__,
      'entry.1447915239': 'Love it',
      'entry.1551617301': 'me@example.com',
    });
  });

  it('leaves the email out when none is given', async () => {
    const fetchFn = post();
    await sendFeedback('Love it', '', fetchFn);
    expect(sent(fetchFn)).not.toHaveProperty('entry.1551617301');
  });

  it('rejects when it could not be sent', async () => {
    const offline = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(sendFeedback('Love it', '', offline)).rejects.toThrow();
  });
});
