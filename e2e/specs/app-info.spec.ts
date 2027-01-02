import { describe, it, expect, test } from '../fixtures';
import { Wait } from '@serenity-js/core';
import { Ensure, equals, includes } from '@serenity-js/assertions';
import { OpenFromTheMenu, OpenTheMoreMenu, PressEscape, SendFeedback } from '../tasks';
import { AboutText, Feedback } from '../questions';
import pkg from '../../package.json' with { type: 'json' };

describe('About and feedback from the sidebar', () => {
  it('About shows the released version and closes with Escape', async ({ actor }) => {
    await actor.attemptsTo(
      OpenFromTheMenu.the('about'),
      Ensure.that(AboutText.shown(), includes(pkg.version)),
      PressEscape.toClose('about'),
    );
  });

  it('sends feedback and says thanks', async ({ actor, feedbackReceived }) => {
    await actor.attemptsTo(
      OpenFromTheMenu.the('feedback'),
      SendFeedback.saying('Love it'),
      Wait.until(Feedback.notice(), equals('Thanks, your feedback was sent.')),
    );
    expect(feedbackReceived).toEqual(['Love it']);
  });
});

describe('Feedback with no connection', () => {
  test.use({ feedbackOnline: false });

  it('says so and keeps the text', async ({ actor }) => {
    await actor.attemptsTo(
      OpenFromTheMenu.the('feedback'),
      SendFeedback.saying('Love it'),
      Wait.until(Feedback.problem(), includes("couldn't be sent")),
      Ensure.that(Feedback.draft(), equals('Love it')),
    );
  });
});

describe('About and feedback on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  it('About opens from the More menu', async ({ actor }) => {
    await actor.attemptsTo(
      OpenTheMoreMenu.now(),
      OpenFromTheMenu.the('about'),
      Ensure.that(AboutText.shown(), includes(pkg.version)),
    );
  });

  it('feedback can be sent from the More menu', async ({ actor, feedbackReceived }) => {
    await actor.attemptsTo(
      OpenTheMoreMenu.now(),
      OpenFromTheMenu.the('feedback'),
      SendFeedback.saying('Love it'),
      Wait.until(Feedback.notice(), equals('Thanks, your feedback was sent.')),
    );
    expect(feedbackReceived).toEqual(['Love it']);
  });
});
