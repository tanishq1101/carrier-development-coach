"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

type ResultEvent = Event & { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
type Recogniser = EventTarget & {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: ResultEvent) => void) | null;
  onerror: ((e: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
};
type Speech = { SpeechRecognition?: new () => Recogniser; webkitSpeechRecognition?: new () => Recogniser };

const never = () => () => {};
const available = () => Boolean((window as unknown as Speech).SpeechRecognition ?? (window as unknown as Speech).webkitSpeechRecognition);

/** Speech to text using what's built into the browser. `onText` gets each finished phrase. */
export function useDictation(onText: (text: string) => void) {
  const supported = useSyncExternalStore(never, available, () => false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const engine = useRef<Recogniser | null>(null);
  const wanted = useRef(false);
  const emit = useRef(onText);
  useEffect(() => {
    emit.current = onText;
  });

  const stop = useCallback(() => {
    wanted.current = false;
    engine.current?.stop();
    setListening(false);
    setInterim("");
  }, []);

  const start = useCallback(() => {
    const w = window as unknown as Speech;
    const Engine = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Engine) return;
    setError("");
    const r = new Engine();
    r.lang = navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let pending = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) emit.current(text.trim());
        else pending += text;
      }
      setInterim(pending);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      wanted.current = false;
      setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "The browser blocked the microphone. Allow it in the address bar, or type your answer." : "Voice input stopped working. Type your answer instead.");
    };
    // Browsers end recognition after a pause. Keep going until the person stops it.
    r.onend = () => {
      if (!wanted.current || engine.current !== r) return setListening(false);
      try {
        r.start();
      } catch {
        setListening(false);
      }
    };
    engine.current = r;
    wanted.current = true;
    r.start();
    setListening(true);
  }, []);

  useEffect(
    () => () => {
      wanted.current = false;
      engine.current?.stop();
    },
    [],
  );
  return { supported, listening, interim, error, start, stop };
}
