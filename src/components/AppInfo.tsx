/* ───────────────────────────────────────────────
   AppInfo.tsx — About, Send feedback, and the phone's More menu
   ─────────────────────────────────────────────── */
import React from 'react';
import { sendFeedback } from '../feedback';
import { Icon } from './Icon';

export type InfoPanel = 'more' | 'about' | 'feedback';

/** A native modal: the browser traps focus, closes on Escape and returns focus. */
function InfoDialog({
  open,
  title,
  onClose,
  testid,
  children,
}: Readonly<{
  open: boolean;
  title: string;
  onClose: () => void;
  testid: string;
  children: React.ReactNode;
}>) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="info-dialog"
      aria-label={title}
      data-testid={testid}
      closedby="any"
      onClose={onClose}
    >
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

export function AppInfo({
  panel,
  setPanel,
  openGuide,
  send = sendFeedback,
}: Readonly<{
  panel: InfoPanel | null;
  setPanel: React.Dispatch<React.SetStateAction<InfoPanel | null>>;
  openGuide: () => void;
  send?: typeof sendFeedback;
}>) {
  // The form stays mounted while closed, so a draft survives until it is sent.
  const [message, setMessage] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [problem, setProblem] = React.useState('');
  const [notice, setNotice] = React.useState('');

  React.useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // A dialog's close event arrives after the next one opened, so it may only clear itself.
  const close = (closing: InfoPanel) => () => setPanel((cur) => (cur === closing ? null : cur));

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setProblem('');
    setSending(true);
    try {
      await send(message.trim(), email.trim());
      setMessage('');
      setEmail('');
      close('feedback')();
      setNotice('Thanks, your feedback was sent.');
    } catch {
      setProblem("Your feedback couldn't be sent. Check your connection and try again.");
      setPanel('feedback'); // it may have been closed while sending
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <InfoDialog open={panel === 'more'} title="More" onClose={close('more')} testid="more-dialog">
        <div className="info-menu">
          <button
            className="ih-btn nav-item"
            onClick={() => {
              setPanel(null);
              openGuide();
            }}
          >
            <Icon.help />
            <span>User guide</span>
          </button>
          <InfoItems setPanel={setPanel} />
        </div>
      </InfoDialog>

      <InfoDialog
        open={panel === 'about'}
        title="About Intention Horizon"
        onClose={close('about')}
        testid="about-dialog"
      >
        <dl className="about-list">
          <dt>Version</dt>
          <dd>{__APP_VERSION__}</dd>
          {__GIT_SHA__ && (
            <>
              <dt>Build</dt>
              <dd>{__GIT_SHA__}</dd>
            </>
          )}
        </dl>
        <a href="https://github.com/prule/intentionhorizon" target="_blank" rel="noreferrer">
          Source on GitHub
        </a>
        <div className="info-actions">
          <button className="ih-btn consent-btn consent-accept" onClick={close('about')}>
            Close
          </button>
        </div>
      </InfoDialog>

      <InfoDialog
        open={panel === 'feedback'}
        title="Send feedback"
        onClose={close('feedback')}
        testid="feedback-dialog"
      >
        <form onSubmit={(e) => void submit(e)}>
          <p>
            Found a bug or have an idea? Tell us. Your message goes through Google Forms, with the
            app’s version. Nothing you track is sent.
          </p>
          <label>
            <span>Message</span>
            <textarea
              className="ih-input"
              data-testid="feedback-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <label>
            <span>Email (optional)</span>
            <input
              className="ih-input"
              data-testid="feedback-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {problem && (
            <p className="info-problem" role="alert" data-testid="feedback-problem">
              {problem}
            </p>
          )}
          <div className="info-actions">
            <button
              type="button"
              className="ih-btn consent-btn consent-decline"
              onClick={close('feedback')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ih-btn consent-btn consent-accept"
              data-testid="feedback-send"
              disabled={sending || !message.trim()}
            >
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
      </InfoDialog>

      <output className="info-notice" data-testid="info-notice">
        {notice}
      </output>
    </>
  );
}

/** The About and Send feedback items, for the sidebar and the More menu. */
export function InfoItems({ setPanel }: Readonly<{ setPanel: (panel: InfoPanel) => void }>) {
  return (
    <>
      <button
        className="ih-btn nav-item"
        data-testid="open-about"
        onClick={() => setPanel('about')}
      >
        <Icon.info />
        <span>About</span>
      </button>
      <button
        className="ih-btn nav-item"
        data-testid="open-feedback"
        onClick={() => setPanel('feedback')}
      >
        <Icon.feedback />
        <span>Send feedback…</span>
      </button>
    </>
  );
}
