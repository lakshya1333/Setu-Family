import { api } from "./api";

/**
 * Sound for the intro, made in the browser (no audio files): a ding when Maa writes, pings as the pile grows,
 * silence, then a rising bridge and a warm chord. Ends with her line in Sarvam's Bulbul voice.
 * Call from a click, because browsers block sound until then. Returns a function that stops it.
 */
export function playIntroSound(): () => void {
  const ctx = new AudioContext();
  void ctx.resume();
  const start = ctx.currentTime + 0.05;
  let stopped = false;

  const tone = (at: number, from: number, length: number, volume: number, to = from, type: OscillatorType = "sine") => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start + at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, start + at + length);
    gain.gain.setValueAtTime(0.0001, start + at);
    gain.gain.exponentialRampToValueAtTime(volume, start + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + at + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start + at);
    osc.stop(start + at + length);
  };

  // Times are in seconds and follow SCENES in components/intro.tsx.
  tone(0.3, 880, 0.35, 0.2);
  tone(0.45, 1320, 0.5, 0.15);
  for (let i = 0; i < 16; i++) tone(2.2 + 2.2 * Math.sqrt(i / 16), 700 + ((i * 263) % 900), 0.12, 0.07 + i * 0.004, undefined, "triangle");
  tone(5.2, 110, 1.2, 0.25, 70); // "Nobody saw it."
  tone(6.6, 220, 1.9, 0.12, 880); // the bridge goes up
  [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => tone(8.6 + i * 0.09, note, 2.2, 0.1));

  // Maa's line, if the voice service answers; the intro works without it.
  api<{ audio: string }>("/speak", "POST", { text: "बेटा, दवाई खत्म हो गई।", language: "hi-IN" })
    .then(({ audio }) => ctx.decodeAudioData(Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)).buffer))
    .then((buffer) => {
      if (stopped) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(Math.max(ctx.currentTime, start + 9.3));
    })
    .catch(() => {});

  return () => {
    if (stopped) return;
    stopped = true;
    void ctx.close();
  };
}
