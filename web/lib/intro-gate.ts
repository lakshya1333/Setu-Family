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

// "Reply" in the intro is remembered until the inbox is on screen, even across a sign-in.
const REPLY = "setu-reply";
export function askReply() {
  try {
    sessionStorage.setItem(REPLY, "1");
  } catch {}
  dispatchEvent(new Event(REPLY));
}
/** Calls `open` once for each tap on Reply. Returns the way to stop listening. */
export function onReply(open: () => void) {
  const take = () => {
    try {
      if (!sessionStorage.getItem(REPLY)) return;
      sessionStorage.removeItem(REPLY);
    } catch {
      return;
    }
    open();
  };
  take();
  addEventListener(REPLY, take);
  return () => removeEventListener(REPLY, take);
}
