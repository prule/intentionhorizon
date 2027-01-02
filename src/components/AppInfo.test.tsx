import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import React, { act } from 'react';
import { AppInfo, type InfoPanel } from './AppInfo';
import type { sendFeedback } from '../feedback';
import { byTestId, click, mount } from '../test/render';

const send = vi.fn<typeof sendFeedback>();
const openGuide = vi.fn();

// jsdom has no modal dialogs; the e2e tests cover the real ones.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});
beforeEach(() => {
  send.mockReset().mockResolvedValue();
  openGuide.mockReset();
});

function Harness({ start }: { start: InfoPanel }) {
  const [panel, setPanel] = React.useState<InfoPanel | null>(start);
  return <AppInfo panel={panel} setPanel={setPanel} openGuide={openGuide} send={send} />;
}

function open(start: InfoPanel) {
  const { container } = mount(<Harness start={start} />);
  const one = <T extends HTMLElement>(id: string) => byTestId(container, id)[0] as T;
  return {
    one,
    isOpen: (id: string) => one<HTMLDialogElement>(id).open,
    type: (id: string, value: string) =>
      act(() => {
        const el = one<HTMLTextAreaElement>(id);
        const proto = Object.getPrototypeOf(el) as object;
        Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }),
    submit: () => act(async () => one('feedback-send').click()),
  };
}

describe('About', () => {
  it('shows the version, the build and a link to the source', () => {
    const app = open('about');
    expect(app.isOpen('about-dialog')).toBe(true);
    expect(app.one('about-dialog').textContent).toContain(__APP_VERSION__);
    expect(app.one('about-dialog').textContent).toContain(__GIT_SHA__);
    expect(app.one('about-dialog').querySelector('a')!.href).toBe(
      'https://github.com/prule/intentionhorizon',
    );
  });
});

describe('More menu', () => {
  it.each(['about', 'feedback'])('swaps itself for %s, which stays open', (item) => {
    const app = open('more');
    click(app.one(`open-${item}`));
    expect(app.isOpen('more-dialog')).toBe(false);
    expect(app.isOpen(`${item}-dialog`)).toBe(true);
  });

  it('opens the user guide and closes', () => {
    const app = open('more');
    click(app.one('more-dialog').querySelector('button')!);
    expect(openGuide).toHaveBeenCalledOnce();
    expect(app.isOpen('more-dialog')).toBe(false);
  });
});

describe('Send feedback', () => {
  it('sends the trimmed message, closes, empties the form and says thanks', async () => {
    const app = open('feedback');
    app.type('feedback-message', '  Love it ');
    await app.submit();
    expect(send).toHaveBeenCalledExactlyOnceWith('Love it', '');
    expect(app.isOpen('feedback-dialog')).toBe(false);
    expect(app.one<HTMLTextAreaElement>('feedback-message').value).toBe('');
    expect(app.one('info-notice').textContent).toBe('Thanks, your feedback was sent.');
  });

  it('cannot be sent while the message is blank', () => {
    const app = open('feedback');
    app.type('feedback-message', '   ');
    expect(app.one<HTMLButtonElement>('feedback-send').disabled).toBe(true);
  });

  it('cannot be sent twice at once', async () => {
    send.mockReturnValue(new Promise(() => {}));
    const app = open('feedback');
    app.type('feedback-message', 'Love it');
    await app.submit();
    expect(app.one<HTMLButtonElement>('feedback-send').disabled).toBe(true);
    expect(app.one('feedback-send').textContent).toBe('Sending…');
  });

  it('reopens with the text kept when it fails after being closed', async () => {
    let fail!: (reason: Error) => void;
    send.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    const app = open('feedback');
    app.type('feedback-message', 'Love it');
    await app.submit();
    act(() => app.one<HTMLDialogElement>('feedback-dialog').close());
    expect(app.isOpen('feedback-dialog')).toBe(false);
    await act(async () => fail(new TypeError('Failed to fetch')));
    expect(app.isOpen('feedback-dialog')).toBe(true);
    expect(app.one('feedback-problem').textContent).toContain("couldn't be sent");
    expect(app.one<HTMLTextAreaElement>('feedback-message').value).toBe('Love it');
    expect(app.one<HTMLButtonElement>('feedback-send').disabled).toBe(false);
  });
});
