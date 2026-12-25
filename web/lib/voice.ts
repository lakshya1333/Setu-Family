"use client";
import { useEffect, useRef, useState } from "react";
import { api, needsSignIn } from "./api";
import type { Language } from "./strings";

const BARS = 24;

/** Records one question. `levels` is the real microphone volume, for the waveform. */
export function useRecorder(onDone: (audio: Blob) => void) {
  const [recording, setRecording] = useState(false);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const stopRef = useRef<(keep: boolean) => void>(() => {});
  useEffect(() => () => stopRef.current(false), []);

  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const parts: Blob[] = [];
    let keep = true;

    const meter = setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      const loud = Math.min(1, Math.sqrt(samples.reduce((s, v) => s + (v - 128) ** 2, 0) / samples.length) / 40);
      setLevels((l) => [...l.slice(1), loud]);
    }, 80);
    const limit = setTimeout(() => stopRef.current(true), 28_000); // Saaras accepts up to 30 seconds

    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = () => {
      clearInterval(meter);
      clearTimeout(limit);
      stream.getTracks().forEach((t) => t.stop());
      context.close();
      setRecording(false);
      setLevels(Array(BARS).fill(0));
      if (keep) onDone(new Blob(parts, { type: recorder.mimeType }));
    };
    stopRef.current = (k) => {
      keep = k;
      if (recorder.state !== "inactive") recorder.stop();
    };
    recorder.start();
    setRecording(true);
  }

  return { recording, levels, start, stop: () => stopRef.current(true) };
}

export async function transcribe(audio: Blob, language: Language) {
  const res = await fetch(`/api/transcribe?language=${language}`, { method: "POST", headers: { "Content-Type": audio.type || "audio/webm" }, body: audio });
  needsSignIn(res, "/transcribe");
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "The recording could not be sent.");
  return data.text as string;
}

/** Plays text through Bulbul. One sound at a time. */
export function useSpeaker() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");

  const stop = () => {
    turn.current++;
    audio.current?.pause();
    setState("idle");
  };
  useEffect(() => () => { turn.current++; audio.current?.pause(); }, []);

  async function play(text: string, language: Language) {
    stop();
    const mine = turn.current;
    setState("loading");
    try {
      const { audio: data } = await api<{ audio: string }>("/speak", "POST", { text, language });
      if (mine !== turn.current) return;
      audio.current = new Audio(`data:audio/wav;base64,${data}`);
      audio.current.onended = () => setState("idle");
      setState("playing");
      // Some phones block sound that starts by itself; the button stays available.
      await audio.current.play().catch(() => setState("idle"));
    } catch (e) {
      if (mine === turn.current) setState("idle");
      throw e;
    }
  }
  return { state, play, stop };
}
