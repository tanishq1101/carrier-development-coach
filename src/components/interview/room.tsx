"use client";

import { Camera, CameraOff, Mic, MicOff, Volume2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ClipboardEvent } from "react";
import { Loader, Logo } from "@/components/stair-glyph";
import { Meter } from "@/components/ui/charts";
import { LoadingNote } from "@/components/ui/loading-note";
import { Button, ButtonLink } from "@/components/ui/primitives";
import { DIMENSIONS, NOT_COVERED, type Dimension } from "@/lib/interview-labels";
import type { AnswerScore } from "@/server/engines/interview";
import type { LiveQuestion } from "@/server/services/interview";
import { useDictation } from "./use-dictation";

type Props = { id: string; role: string; company: string | null; secure: boolean; total: number; minutes: number };
type Phase = "lobby" | "loading" | "question" | "feedback" | "finishing" | "blocked";
type Feedback = AnswerScore & { outline: string };

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const never = () => () => {};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Room({ id, role, company, secure, total, minutes }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("lobby");
  const [question, setQuestion] = useState<LiveQuestion | null>(null);
  const [answer, setAnswer] = useState("");
  const [left, setLeft] = useState(0);
  const [feedback, setFeedback] = useState<{ last: boolean; result: Feedback } | null>(null);
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const [outside, setOutside] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState("");
  const seat = useRef<string | null>(null);
  const deadline = useRef(0);
  const lastCut = useRef("");
  const armed = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const canFullscreen = useSyncExternalStore(never, () => document.fullscreenEnabled, () => true);
  const secondScreen = useSyncExternalStore(never, () => Boolean((screen as Screen & { isExtended?: boolean }).isExtended), () => false);

  const canSpeak = useSyncExternalStore(never, () => "speechSynthesis" in window, () => false);

  const seatKey = `interview-seat-${id}`;
  const draftKey = (q: string) => `interview-draft-${q}`;
  const dictation = useDictation(useCallback((text: string) => setAnswer((a) => (a && !/\s$/.test(a) ? `${a} ` : a) + text), []));

  const call = useCallback(
    async <T,>(body: Record<string, unknown>, keepalive = false): Promise<T> => {
      const res = await fetch(`/api/interview/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive });
      const data = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) throw new ApiError(data.error ?? "That didn't go through. Try again.", res.status);
      return data;
    },
    [id],
  );

  const log = useCallback(
    (type: string) => {
      if (secure && armed.current && seat.current) call({ op: "event", seat: seat.current, type }, true).catch(() => {});
    },
    [call, secure],
  );

  const show = useCallback(
    (q: LiveQuestion) => {
      deadline.current = Date.now() + q.secondsLeft * 1000;
      setLeft(q.secondsLeft);
      setQuestion(q);
      setAnswer(sessionStorage.getItem(draftKey(q.id)) ?? "");
      setFeedback(null);
      setProblem("");
      setPhase("question");
      armed.current = true;
      setTimeout(() => box.current?.focus(), 100);
      if (readAloud && "speechSynthesis" in window) {
        speechSynthesis.cancel();
        speechSynthesis.speak(new SpeechSynthesisUtterance(q.prompt));
      }
    },
    [readAloud],
  );

  const leaveFullscreen = () => {
    armed.current = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  const fail = useCallback((err: unknown) => {
    const blocked = err instanceof ApiError && err.status === 409;
    setProblem(err instanceof ApiError ? err.message : "Couldn't reach the server. Check your connection. Your answer is still here.");
    if (blocked) {
      leaveFullscreen();
      setPhase("blocked");
    }
  }, []);

  const finish = useCallback(async () => {
    leaveFullscreen();
    setPhase("finishing");
    setProblem("");
    try {
      await call({ op: "finish", seat: seat.current });
      stream?.getTracks().forEach((t) => t.stop());
      sessionStorage.removeItem(seatKey);
      router.replace(`/dashboard/interview/${id}`);
      router.refresh(); // the sidebar was last drawn before this interview counted
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "Marking didn't finish.");
    }
  }, [call, id, router, seatKey, stream]);

  const advance = useCallback(async () => {
    setPhase("loading");
    try {
      const { question: next } = await call<{ question: LiveQuestion | null }>({ op: "next", seat: seat.current });
      if (next) show(next);
      else await finish();
    } catch (err) {
      fail(err);
      if (!(err instanceof ApiError && err.status === 409)) setPhase("feedback");
    }
  }, [call, fail, finish, show]);

  async function begin() {
    setProblem("");
    if (secure && canFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        return setProblem("Full screen was blocked. Allow it to start a secure interview, or go back and choose practice mode.");
      }
    }
    setPhase("loading");
    try {
      const open = await call<{ seat: string; question: LiveQuestion | null }>({ op: "open", seat: sessionStorage.getItem(seatKey) });
      seat.current = open.seat;
      sessionStorage.setItem(seatKey, open.seat);
      if (open.question) show(open.question);
      else {
        const { question: next } = await call<{ question: LiveQuestion | null }>({ op: "next", seat: open.seat });
        if (next) show(next);
        else return void finish();
      }
      if (secure && secondScreen) call({ op: "event", seat: open.seat, type: "second_screen" }).catch(() => {});
    } catch (err) {
      leaveFullscreen();
      setProblem(err instanceof ApiError ? err.message : "Couldn't reach the server. Check your connection and try again.");
      setPhase("lobby");
    }
  }

  const submit = useCallback(async () => {
    if (!question || sending) return;
    dictation.stop();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    setSending(true);
    setProblem("");
    try {
      const res = await call<{ last: boolean; feedback: Feedback | null }>({ op: "answer", seat: seat.current, questionId: question.id, text: answer });
      sessionStorage.removeItem(draftKey(question.id));
      if (res.feedback) {
        setFeedback({ last: res.last, result: res.feedback });
        setPhase("feedback");
      } else if (res.last) await finish();
      else await advance();
    } catch (err) {
      fail(err);
    }
    setSending(false);
  }, [advance, answer, call, dictation, fail, finish, question, sending]);

  // The clock follows a fixed deadline, so a sleeping tab can't stretch it. The server checks it again.
  useEffect(() => {
    if (phase !== "question") return;
    const tick = setInterval(() => setLeft(Math.max(0, Math.round((deadline.current - Date.now()) / 1000))), 250);
    return () => clearInterval(tick);
  }, [phase, question]);
  const expired = phase === "question" && left === 0;
  const auto = useRef(submit);
  useEffect(() => {
    auto.current = submit;
  });
  useEffect(() => {
    if (!expired) return;
    void auto.current();
    // If the connection is down when time runs out, keep trying to hand the answer in.
    const retry = setInterval(() => void auto.current(), 5000);
    return () => clearInterval(retry);
  }, [expired, question]);

  useEffect(() => {
    if (question && phase === "question") sessionStorage.setItem(draftKey(question.id), answer);
  }, [answer, phase, question]);

  useEffect(() => {
    if (!secure || (phase !== "question" && phase !== "loading")) return;
    let blur: ReturnType<typeof setTimeout>;
    const onScreen = () => {
      const out = !document.fullscreenElement;
      setOutside(out);
      if (out) log("left_fullscreen");
    };
    const onHidden = () => {
      clearTimeout(blur);
      if (document.hidden) log("tab_hidden");
    };
    const onBlur = () => {
      // Leaving full screen or switching tab also blurs the window. Those are logged once, under their own name.
      blur = setTimeout(() => !document.hidden && document.fullscreenElement && !document.hasFocus() && log("window_blur"), 300);
    };
    document.addEventListener("fullscreenchange", onScreen);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("blur", onBlur);
    return () => {
      clearTimeout(blur);
      document.removeEventListener("fullscreenchange", onScreen);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", onBlur);
    };
  }, [log, phase, secure]);

  useEffect(() => {
    if (phase !== "question") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [phase]);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    const ended = () => {
      log("camera_off");
      setStream(null);
    };
    track?.addEventListener("ended", ended);
    return () => track?.removeEventListener("ended", ended);
  }, [log, stream, phase]);
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  async function toggleCamera() {
    setCameraError("");
    if (stream) {
      if (phase === "question") log("camera_off");
      return setStream(null);
    }
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { width: 640 }, audio: false }));
    } catch {
      setCameraError("No camera, or the browser blocked it. You can carry on without one.");
    }
  }

  const onPaste = (e: ClipboardEvent) => {
    if (!secure) return;
    const text = e.clipboardData.getData("text").trim();
    // Moving your own words around isn't pasting an answer.
    if (text && (text === lastCut.current || answer.includes(text))) return;
    e.preventDefault();
    log("paste");
    setProblem("Pasting is off in secure mode. It was noted in your report.");
  };
  const noCopy = (e: ClipboardEvent) => {
    if (!secure) return;
    e.preventDefault();
    log("copy");
  };

  const preview = stream && <video ref={video} autoPlay muted playsInline aria-label="Your camera preview" className="aspect-video w-full -scale-x-100 rounded-md bg-dado-deep object-cover" />;
  const notice = problem && (
    <p role="alert" className="rounded-md bg-bad-wash px-4 py-3 text-sm text-ink">
      {problem}
    </p>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-wall">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b-[3px] border-brass bg-dado px-4 text-on-dado sm:px-6">
        <Logo className="size-7" />
        <p className="min-w-0 grow truncate text-sm font-semibold">
          {role}
          {company && ` at ${company}`}
        </p>
        <p className="shrink-0 text-sm">{secure ? "Secure" : "Practice"}</p>
      </header>

      <main id="main" className="mx-auto grid w-full max-w-5xl grow content-start gap-6 px-4 py-8 sm:px-6 lg:py-12">
        {phase === "lobby" && (
          <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div className="grid gap-5">
              <h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)]">{secure ? "Before the clock starts" : "Ready when you are"}</h1>
              <p className="text-soft">
                {total} questions, up to {minutes} minutes. Each question has its own clock, and the answer is handed in when it reaches zero.
              </p>
              {secure ? (
                <ul className="grid gap-3 text-sm">
                  <li>
                    <strong>It stays full screen.</strong> {canFullscreen ? "Leaving is recorded, and the question is hidden until you return." : "This browser can't do full screen, so only leaving the window is recorded."}
                  </li>
                  <li>
                    <strong>One attempt per question.</strong> The next question loads only after you hand in the current one.
                  </li>
                  <li>
                    <strong>Pasting is blocked.</strong> Switching tabs, clicking outside the window and trying to paste go in your report with the time.
                  </li>
                  <li>
                    <strong>No feedback until the end.</strong>
                  </li>
                  {secondScreen && (
                    <li className="rounded-md bg-warn-wash px-4 py-3">
                      <strong>A second screen is connected.</strong> Disconnect it before you begin, or it will be noted.
                    </li>
                  )}
                </ul>
              ) : (
                <p className="text-sm text-soft">You get feedback after each answer. The clock stops while you read it.</p>
              )}
              {canSpeak && (
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={readAloud} onChange={(e) => setReadAloud(e.target.checked)} className="size-5 accent-dado" />
                  Read each question aloud
                </label>
              )}
              {notice}
              <div className="flex flex-wrap gap-2">
                <Button size="lg" onClick={begin}>
                  {secure ? "Go full screen and begin" : "Begin"}
                </Button>
                <ButtonLink href="/dashboard/interview" size="lg" tone="quiet">
                  Not now
                </ButtonLink>
              </div>
            </div>
            <div className="rounded-lg border border-line bg-surface p-5">
              {preview ?? (
                <div className="grid aspect-video place-items-center rounded-md bg-sunk text-soft">
                  <CameraOff className="size-8" aria-hidden="true" />
                </div>
              )}
              <Button tone="plain" size="sm" className="mt-4" onClick={toggleCamera}>
                {stream ? "Turn camera off" : "Turn camera on"}
              </Button>
              <p className="mt-3 text-xs text-soft">{cameraError || "Optional. Seeing yourself helps you practise eye contact. The picture stays in this browser and is never recorded or sent."}</p>
            </div>
          </div>
        )}

        {phase === "loading" && <LoadingNote>Loading the question</LoadingNote>}

        {phase === "question" && question && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-soft">
                Question {question.position + 1} of {question.total}
              </p>
              <p role="timer" aria-label={`${left} seconds left`} className={`tabular text-[1.75rem] font-bold leading-none ${left <= 20 ? "text-bad" : ""}`}>
                {clock(left)}
              </p>
            </div>
            <Meter value={left} max={question.seconds} label="Time left" className="-mt-3" />
            {secure && outside && canFullscreen ? (
              <div className="rounded-lg border-2 border-bad bg-surface p-8 text-center">
                <h1 className="text-[1.5rem]">You left full screen</h1>
                <p className="mx-auto mt-2 max-w-[48ch] text-soft">It was recorded. The question is hidden, and the clock is still running.</p>
                <Button className="mt-5" onClick={() => document.documentElement.requestFullscreen().catch(() => setProblem("Full screen was blocked by the browser."))}>
                  Return to full screen
                </Button>
              </div>
            ) : (
              <div className={`grid items-start gap-6 ${stream ? "lg:grid-cols-[1fr_15rem]" : ""}`}>
                <div className="grid gap-5">
                  <div onCopy={noCopy} onCut={noCopy} className={secure ? "select-none" : ""}>
                    <p className="text-sm text-soft">
                      {question.persona.name}, {question.persona.title.toLowerCase()}
                    </p>
                    <h1 className="mt-1.5 whitespace-pre-line text-[clamp(1.375rem,1.1rem+1.1vw,1.875rem)] leading-snug [font-stretch:104%]">{question.prompt}</h1>
                  </div>
                  <div>
                    <label htmlFor="answer" className="mb-1.5 block text-sm font-semibold">
                      Your answer
                    </label>
                    <textarea
                      id="answer"
                      ref={box}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      onPaste={onPaste}
                      onCut={() => (lastCut.current = window.getSelection()?.toString().trim() ?? "")}
                      onDrop={(e) => secure && e.preventDefault()}
                      rows={question.kind === "code" ? 14 : 9}
                      maxLength={12000}
                      spellCheck={question.kind !== "code"}
                      autoComplete="off"
                      className={`w-full rounded-md border border-line bg-surface px-4 py-3 ${question.kind === "code" ? "font-mono text-sm" : ""}`}
                    />
                    <p className="mt-1 min-h-5 text-sm italic text-soft" aria-live="polite">
                      {dictation.interim || dictation.error}
                    </p>
                  </div>
                  {notice}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="lg" onClick={submit} busy={sending}>
                      {sending ? "Handing in" : question.position + 1 === question.total ? "Hand in and finish" : "Hand in answer"}
                    </Button>
                    {dictation.supported && question.kind !== "code" && (
                      <Button tone="plain" size="lg" aria-pressed={dictation.listening} onClick={dictation.listening ? dictation.stop : dictation.start}>
                        {dictation.listening ? <MicOff className="size-5" aria-hidden="true" /> : <Mic className="size-5" aria-hidden="true" />}
                        {dictation.listening ? "Stop listening" : "Answer by voice"}
                      </Button>
                    )}
                    {readAloud && (
                      <Button tone="quiet" size="lg" onClick={() => (speechSynthesis.cancel(), speechSynthesis.speak(new SpeechSynthesisUtterance(question.prompt)))} aria-label="Read the question again">
                        <Volume2 className="size-5" aria-hidden="true" />
                      </Button>
                    )}
                    <Button tone="quiet" size="lg" onClick={toggleCamera} aria-label={stream ? "Turn camera off" : "Turn camera on"}>
                      {stream ? <CameraOff className="size-5" aria-hidden="true" /> : <Camera className="size-5" aria-hidden="true" />}
                    </Button>
                  </div>
                </div>
                {stream && <div className="max-lg:hidden">{preview}</div>}
              </div>
            )}
          </>
        )}

        {phase === "feedback" && (
          <div className="grid max-w-3xl gap-6">
            {feedback && (
              <>
                <div>
                  <h1 className="text-[1.75rem]">{feedback.result.score} out of 100</h1>
                  <p className="mt-1 text-soft">{question?.prompt}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(Object.entries(feedback.result.dimensions) as [Dimension, number][]).map(([k, v]) => (
                    <div key={k}>
                      <p className="flex justify-between text-sm">
                        <span className="font-medium">{DIMENSIONS[k]}</span>
                        <span className="tabular">{Math.round(v * 10) / 10} of 10</span>
                      </p>
                      <Meter value={v} max={10} label={DIMENSIONS[k]} graded className="mt-1.5" />
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-line bg-surface p-5 text-sm">
                  {feedback.result.good && <p className="mb-3">{feedback.result.good}</p>}
                  <p className="font-semibold">{feedback.result.fix}</p>
                  {feedback.result.missed.length > 0 && !feedback.result.fix.startsWith(NOT_COVERED) && <p className="mt-3 text-soft">Not covered: {feedback.result.missed.join("; ")}.</p>}
                  <p className="mt-3 border-l-2 border-brass pl-3">{feedback.result.outline}</p>
                </div>
              </>
            )}
            {notice}
            <div>
              <Button size="lg" onClick={() => (feedback?.last ? finish() : advance())}>
                {feedback?.last ? "See the report" : "Next question"}
              </Button>
            </div>
          </div>
        )}

        {phase === "finishing" && (
          <div className="py-20 text-center">
            {!problem && <Loader className="mx-auto mb-5 size-16 text-dado dark:text-on-dado-soft" />}
            <h1 className="text-[1.75rem]">{problem ? "Your answers are saved" : "Marking your answers"}</h1>
            <p role="status" className="mt-2 text-soft">
              {problem || "This can take up to half a minute."}
            </p>
            {problem && (
              <Button className="mt-5" onClick={finish}>
                Try again
              </Button>
            )}
          </div>
        )}

        {phase === "blocked" && (
          <div className="mx-auto max-w-xl py-16 text-center">
            <h1 className="text-[1.75rem]">This tab is no longer in the interview</h1>
            <p className="mt-2 text-soft">{problem}</p>
            <Link href="/dashboard/interview" className="prose-link mt-5 inline-block">
              Back to interviews
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
