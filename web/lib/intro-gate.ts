/** Holds a sign-in redirect while the first-visit intro is on screen, so the story is never cut off. */
let done = Promise.resolve();
let finish = () => {};
let playing = false;

export function introStarted() {
  if (playing) return;
  playing = true;
  done = new Promise((resolve) => (finish = resolve));
}
export function introEnded() {
  playing = false;
  finish();
}
/** Runs now, or when the intro closes. Says whether this person was watching it, which means a first visit. */
export function afterIntro(run: (firstVisit: boolean) => void) {
  const watched = playing;
  void done.then(() => run(watched));
}
