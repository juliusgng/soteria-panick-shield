import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  ALL_TRIGGER_PHRASES,
  DEMO_NORMAL_CALL_LINES,
  DEMO_SCAM_CALL_LINES,
  analyzeLocalCallSignals,
  type ThreatAnalysisResult,
} from "../data/kavachData";
import { canSpeak, speakCalmly, stopSpeaking } from "../utils/speech";
import { PanicShieldView } from "./PanicShieldView";

type ListenerStatus =
  | "idle"
  | "listening"
  | "demo_scam"
  | "demo_safe"
  | "verifying"
  | "verdict_scam"
  | "verdict_safe"
  | "verdict_suspicious"
  | "error";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderHighlightedTranscript(text: string) {
  if (!text.trim()) return null;
  const regex = new RegExp(
    `(${ALL_TRIGGER_PHRASES.map(escapeRegExp).join("|")})`,
    "gi"
  );
  const parts = text.split(regex);
  return parts.map((part, i) => {
    const isHit = ALL_TRIGGER_PHRASES.some(
      (p) => p.toLowerCase() === part.toLowerCase()
    );
    if (isHit) {
      return (
        <mark
          key={i}
          className="bg-[#EF4444]/20 text-[#FCA5A5] border border-[#7F1D1D] font-semibold px-1.5 py-0.5 rounded-md"
        >
          {part}
        </mark>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

const VERIFY_TIMEOUT_MS = 10_000;
const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const SIGNAL_CATEGORIES = ["Authority", "Threat", "Secrecy", "Money"] as const;

interface LiveCallListenerProps {
  autoDemoNonce?: number;
  onThreatToneChange?: (isDanger: boolean) => void;
  onOpenInstantPanic?: () => void;
}

export function LiveCallListener({
  autoDemoNonce = 0,
  onThreatToneChange,
  onOpenInstantPanic,
}: LiveCallListenerProps = {}) {
  const [status, setStatus] = useState<ListenerStatus>("idle");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [geminiResult, setGeminiResult] = useState<ThreatAnalysisResult | null>(
    null
  );
  const [showFullShield, setShowFullShield] = useState(false);
  const [isVerifyingInBg, setIsVerifyingInBg] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speakDemoAudio, setSpeakDemoAudio] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const demoTimersRef = useRef<number[]>([]);
  const activeFetchRef = useRef<AbortController | null>(null);
  const lastVerifiedLengthRef = useRef(0);
  const fullTranscriptRef = useRef("");
  const shouldKeepListeningRef = useRef(false);

  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);

  const combinedTranscript = useMemo(() => {
    return [finalTranscript.trim(), interimTranscript.trim()]
      .filter(Boolean)
      .join(" ");
  }, [finalTranscript, interimTranscript]);

  useEffect(() => {
    fullTranscriptRef.current = combinedTranscript;
  }, [combinedTranscript]);

  const localSignals = useMemo(
    () => analyzeLocalCallSignals(combinedTranscript),
    [combinedTranscript]
  );

  const clearDemoTimers = useCallback(() => {
    for (const id of demoTimersRef.current) {
      window.clearTimeout(id);
    }
    demoTimersRef.current = [];
  }, []);

  const stopRecognition = useCallback(() => {
    shouldKeepListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped recognition
      }
      recognitionRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearDemoTimers();
      stopRecognition();
      activeFetchRef.current?.abort();
      stopSpeaking();
    };
  }, [clearDemoTimers, stopRecognition]);

  const verifyWithGemini = useCallback(
    async (textToCheck: string, isFinalCheck: boolean) => {
      const cleaned = textToCheck.trim();
      if (cleaned.length < 15) {
        if (isFinalCheck) {
          setStatus("idle");
          setErrorMessage(
            "Not enough speech was heard yet. Speak a full sentence closer to the mic, or click 'Demo Scam Call'."
          );
        }
        return;
      }

      activeFetchRef.current?.abort();
      const controller = new AbortController();
      activeFetchRef.current = controller;
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        VERIFY_TIMEOUT_MS
      );

      if (isFinalCheck) {
        setStatus("verifying");
      } else {
        setIsVerifyingInBg(true);
      }

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleaned, source: "call" }),
          signal: controller.signal,
        });

        const data = await res.json();
        if (!res.ok) {
          if (isFinalCheck) {
            setStatus("error");
            setErrorMessage(
              data?.error ||
                "Could not verify the transcript right now. If someone is threatening arrest, cut the call immediately."
            );
          }
          return;
        }

        const parsed = data as ThreatAnalysisResult;
        setGeminiResult(parsed);
        lastVerifiedLengthRef.current = cleaned.length;

        const isConfirmedScam =
          parsed.riskLevel === "CRITICAL_SCAM" ||
          parsed.riskLevel === "HIGH_RISK" ||
          parsed.riskScore >= 70;

        if (isConfirmedScam) {
          stopRecognition();
          clearDemoTimers();
          stopSpeaking();
          setStatus("verdict_scam");
          setShowFullShield(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        if (isFinalCheck) {
          if (parsed.riskLevel === "LIKELY_SAFE") {
            setStatus("verdict_safe");
          } else {
            setStatus("verdict_suspicious");
          }
        }
      } catch (err: unknown) {
        const e = err as { name?: string };
        if (isFinalCheck) {
          setStatus("error");
          setErrorMessage(
            e?.name === "AbortError"
              ? "Verification took longer than 10 seconds and was stopped. Tap 'Check Again' — and if someone is threatening you, cut the call immediately."
              : "Could not reach the server. Remember: real Indian Police never arrest anyone over video calls."
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (activeFetchRef.current === controller) {
          activeFetchRef.current = null;
        }
        setIsVerifyingInBg(false);
      }
    },
    [clearDemoTimers, stopRecognition]
  );

  useEffect(() => {
    if (status !== "listening") return;
    const cleaned = finalTranscript.trim();
    const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
    const growth = cleaned.length - lastVerifiedLengthRef.current;

    if (wordCount >= 12 && growth >= 55 && !isVerifyingInBg) {
      const id = window.setTimeout(() => {
        void verifyWithGemini(fullTranscriptRef.current, false);
      }, 900);
      return () => window.clearTimeout(id);
    }
  }, [finalTranscript, status, isVerifyingInBg, verifyWithGemini]);

  function handleStartMic() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMessage(
        "Live microphone recognition isn’t supported in this browser. Try Chrome or Safari — or test with 'Demo Scam Call' below."
      );
      return;
    }

    clearDemoTimers();
    stopSpeaking();
    activeFetchRef.current?.abort();
    setErrorMessage(null);
    setGeminiResult(null);
    setShowFullShield(false);
    setFinalTranscript("");
    setInterimTranscript("");
    lastVerifiedLengthRef.current = 0;
    shouldKeepListeningRef.current = true;

    const recognition = new Ctor();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let nextFinal = "";
      let nextInterim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || "";
        if (res.isFinal) {
          nextFinal += piece + " ";
        } else {
          nextInterim += piece;
        }
      }
      if (nextFinal) {
        setFinalTranscript((prev) => (prev + " " + nextFinal).trim());
      }
      setInterimTranscript(nextInterim);
    };

    recognition.onerror = (event) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        shouldKeepListeningRef.current = false;
        setStatus("idle");
        setErrorMessage(
          "Microphone access was blocked. Allow microphone permission in your browser — or click 'Demo Scam Call' to test immediately."
        );
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setErrorMessage(
          "Microphone had a brief hiccup. Speak closer to the mic, or use the demo buttons."
        );
      }
    };

    recognition.onend = () => {
      if (shouldKeepListeningRef.current) {
        try {
          recognition.start();
        } catch {
          shouldKeepListeningRef.current = false;
          setStatus("idle");
        }
      }
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setStatus("listening");
    } catch {
      shouldKeepListeningRef.current = false;
      setErrorMessage(
        "Could not start the microphone. Check permission or try 'Demo Scam Call'."
      );
    }
  }

  function handleStopAndVerify() {
    const captured = fullTranscriptRef.current;
    stopRecognition();
    clearDemoTimers();
    stopSpeaking();
    setInterimTranscript("");
    setFinalTranscript(captured);
    void verifyWithGemini(captured, true);
  }

  function handleRunDemo(kind: "scam" | "safe") {
    stopRecognition();
    clearDemoTimers();
    stopSpeaking();
    activeFetchRef.current?.abort();

    setErrorMessage(null);
    setGeminiResult(null);
    setShowFullShield(false);
    setFinalTranscript("");
    setInterimTranscript("");
    lastVerifiedLengthRef.current = 0;

    const lines =
      kind === "scam" ? DEMO_SCAM_CALL_LINES : DEMO_NORMAL_CALL_LINES;
    setStatus(kind === "scam" ? "demo_scam" : "demo_safe");

    if (speakDemoAudio && canSpeak()) {
      speakCalmly(lines.join(" "));
    }

    let accumulated = "";
    const stepMs = kind === "scam" ? 1350 : 1200;

    lines.forEach((line, idx) => {
      const id = window.setTimeout(() => {
        accumulated = (accumulated + " " + line).trim();
        setFinalTranscript(accumulated);
        setInterimTranscript("");

        if (idx === lines.length - 1) {
          const verifyId = window.setTimeout(() => {
            stopSpeaking();
            void verifyWithGemini(accumulated, true);
          }, 650);
          demoTimersRef.current.push(verifyId);
        }
      }, idx * stepMs + 250);
      demoTimersRef.current.push(id);
    });
  }

  function handleReset() {
    stopRecognition();
    clearDemoTimers();
    stopSpeaking();
    activeFetchRef.current?.abort();
    setStatus("idle");
    setFinalTranscript("");
    setInterimTranscript("");
    setGeminiResult(null);
    setShowFullShield(false);
    setErrorMessage(null);
    lastVerifiedLengthRef.current = 0;
  }

  const isActiveStream =
    status === "listening" || status === "demo_scam" || status === "demo_safe";

  const displayScore = geminiResult
    ? geminiResult.riskScore
    : localSignals.score;

  const isThreatElevated = displayScore >= 60 || status === "demo_scam";

  const lastHandledDemoRef = useRef(0);
  useEffect(() => {
    if (autoDemoNonce > 0 && autoDemoNonce !== lastHandledDemoRef.current) {
      lastHandledDemoRef.current = autoDemoNonce;
      handleRunDemo("scam");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDemoNonce]);

  useEffect(() => {
    onThreatToneChange?.(showFullShield || isThreatElevated);
  }, [showFullShield, isThreatElevated, onThreatToneChange]);

  const strokeColor =
    displayScore >= 70
      ? "#EF4444"
      : displayScore >= 35
      ? "#F59E0B"
      : "#22C55E";

  const scoreTextColor =
    displayScore >= 70
      ? "text-[#FCA5A5]"
      : displayScore >= 35
      ? "text-[#FCD34D]"
      : "text-[#86EFAC]";

  const strokeDashoffset =
    RING_CIRCUMFERENCE - (displayScore / 100) * RING_CIRCUMFERENCE;

  if (showFullShield && geminiResult) {
    const redFlags =
      geminiResult.pressureTactics.length > 0
        ? geminiResult.pressureTactics.map((t) => t.name)
        : localSignals.matchedPhrases.slice(0, 5);
    const summary =
      geminiResult.impersonatedAgency &&
      geminiResult.impersonatedAgency.toLowerCase() !== "none detected"
        ? `Caller impersonated ${geminiResult.impersonatedAgency}`
        : "Detected fake digital arrest call";

    return (
      <PanicShieldView
        redFlagLabels={redFlags}
        triageSummary={summary}
        geminiResult={geminiResult}
        resetLabel="Listen to Another Call"
        onReset={handleReset}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Sleek True-Black Two-Column Console */}
      <div className="rounded-3xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left: Ambient Radial Mic Stage */}
          <div
            className={`lg:col-span-5 p-7 sm:p-9 lg:border-r border-b lg:border-b-0 border-[#1D2421] flex flex-col items-center justify-between text-center gap-7 transition-colors ${
              isThreatElevated ? "mic-spotlight-red" : "mic-spotlight-green"
            }`}
          >
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#86EFAC]">
                Speakerphone Shield · en-IN
              </p>
              <h1 className="font-display text-3xl sm:text-[2.15rem] font-bold text-[#F4F6F5] leading-[1.1]">
                Put Call on Speaker
              </h1>
              <p className="text-sm text-[#B4C0B9] max-w-xs mx-auto leading-relaxed">
                Tap once to listen live. Single innocent words never trigger an
                alarm.
              </p>
            </div>

            {/* Central Circular Shield Mic Button */}
            <div className="flex flex-col items-center">
              <div className="relative flex items-center justify-center my-2">
                {isActiveStream && (
                  <>
                    <span
                      aria-hidden="true"
                      className={`absolute w-40 h-40 rounded-full border animate-sos-ring ${
                        isThreatElevated
                          ? "border-[#EF4444]"
                          : "border-[#22C55E]"
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute w-40 h-40 rounded-full border animate-sos-ring-delayed ${
                        isThreatElevated
                          ? "border-[#EF4444]"
                          : "border-[#22C55E]"
                      }`}
                    />
                  </>
                )}

                <button
                  type="button"
                  disabled={status === "verifying"}
                  onClick={isActiveStream ? handleStopAndVerify : handleStartMic}
                  aria-label={
                    isActiveStream
                      ? "Stop listening and verify call"
                      : "Start live speakerphone listener"
                  }
                  className={`relative z-10 w-40 h-40 rounded-full flex flex-col items-center justify-center gap-2 font-display font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-70 border ${
                    isActiveStream
                      ? isThreatElevated
                        ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white border-[#FCA5A5]/50 shadow-[0_0_45px_rgba(239,68,68,0.35)]"
                        : "bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] border-[#86EFAC] shadow-[0_0_45px_rgba(34,197,94,0.3)]"
                      : "bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] border-[#86EFAC]/60 shadow-[0_0_38px_rgba(34,197,94,0.22)]"
                  }`}
                >
                  {status === "verifying" ? (
                    <>
                      <Loader2
                        className="w-9 h-9 animate-spin"
                        aria-hidden="true"
                      />
                      <span className="text-sm">Verifying...</span>
                    </>
                  ) : isActiveStream ? (
                    <>
                      <Square
                        className="w-7 h-7 fill-current"
                        aria-hidden="true"
                      />
                      <span className="text-sm leading-tight">
                        Stop &amp; Check
                      </span>
                    </>
                  ) : speechSupported ? (
                    <>
                      <Mic
                        className="w-9 h-9 stroke-[2.2]"
                        aria-hidden="true"
                      />
                      <span className="text-base leading-tight">
                        Start Listening
                      </span>
                    </>
                  ) : (
                    <>
                      <MicOff className="w-8 h-8" aria-hidden="true" />
                      <span className="text-xs px-3 leading-tight">
                        Mic Unavailable
                      </span>
                    </>
                  )}
                </button>
              </div>

              <p className="mt-4 text-xs font-medium text-[#B4C0B9]">
                {status === "listening"
                  ? "Listening to speakerphone..."
                  : status === "demo_scam"
                  ? "Playing simulated CBI scam call..."
                  : status === "demo_safe"
                  ? "Playing simulated normal call..."
                  : status === "verifying"
                  ? "Verifying full context with Gemini..."
                  : "Ready · Tap the button to start"}
              </p>
            </div>

            {/* Clean Demo Controls */}
            <div className="w-full pt-5 border-t border-[#1D2421] space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={status === "verifying"}
                  onClick={() => handleRunDemo("scam")}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#111614] hover:bg-[#1D090A] border border-[#1D2421] hover:border-[#7F1D1D] text-[#FCA5A5] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Play
                    className="w-3 h-3 fill-current shrink-0"
                    aria-hidden="true"
                  />
                  <span>Demo Scam Call</span>
                </button>

                <button
                  type="button"
                  disabled={status === "verifying"}
                  onClick={() => handleRunDemo("safe")}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#111614] hover:bg-[#071A10] border border-[#1D2421] hover:border-[#14532D] text-[#86EFAC] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Test Normal Call</span>
                </button>
              </div>

              {canSpeak() && (
                <button
                  type="button"
                  aria-pressed={speakDemoAudio}
                  onClick={() => {
                    if (speakDemoAudio) stopSpeaking();
                    setSpeakDemoAudio((prev) => !prev);
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg text-[#85948C] hover:text-[#F4F6F5] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {speakDemoAudio ? (
                    <>
                      <Volume2
                        className="w-3.5 h-3.5 text-[#22C55E]"
                        aria-hidden="true"
                      />
                      <span>Demo voice on</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Demo voice muted</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Right: Hairline-Separated Live Threat Ring + Transcript */}
          <div className="lg:col-span-7 flex flex-col divide-y divide-[#1D2421]">
            {/* Row 1: Radial SVG Threat Score + 4-Category Live Signal Row */}
            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#85948C]">
                    {geminiResult
                      ? "Gemini verified risk score"
                      : "Real-time threat monitor"}
                  </p>
                  <p
                    className={`font-display text-2xl sm:text-[1.7rem] font-bold leading-tight ${scoreTextColor}`}
                  >
                    {geminiResult?.riskLevel === "LIKELY_SAFE"
                      ? "Safe / No Scam Detected"
                      : displayScore >= 70
                      ? "High Scam Risk Detected"
                      : displayScore >= 35
                      ? "Suspicious — Checking Context"
                      : isActiveStream
                      ? isVerifyingInBg
                        ? "Verifying with Gemini..."
                        : "Monitoring call safely"
                      : "Standing by"}
                  </p>
                  <p className="text-xs text-[#B4C0B9] pt-0.5">
                    Requires multi-category pressure signals — never a single word.
                  </p>
                </div>

                {/* Enlarged SVG Circular Gauge */}
                <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                  <svg
                    className="w-24 h-24 -rotate-90"
                    viewBox="0 0 88 88"
                    aria-hidden="true"
                  >
                    <circle
                      cx="44"
                      cy="44"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#1D2421"
                      strokeWidth="6"
                    />
                    <circle
                      cx="44"
                      cy="44"
                      r={RING_RADIUS}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span
                    className={`absolute font-mono-num text-xl font-bold ${scoreTextColor}`}
                  >
                    {displayScore}%
                  </span>
                </div>
              </div>

              {/* Clean Unboxed 4-Category Anti-False-Alarm Indicators */}
              <div className="pt-4 border-t border-[#1D2421] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num">
                {SIGNAL_CATEGORIES.map((category) => {
                  const hit = localSignals.categoriesHit.some((c) =>
                    c.toLowerCase().includes(category.toLowerCase())
                  );
                  return (
                    <div
                      key={category}
                      className={`flex items-center justify-between sm:justify-start gap-1.5 ${
                        hit
                          ? "text-[#FCA5A5] font-semibold"
                          : "text-[#85948C]"
                      }`}
                    >
                      <span>{hit ? "×" : "·"}</span>
                      <span>{category}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Live Transcript Stream */}
            <div
              aria-live="polite"
              className="flex-1 p-6 sm:p-8 min-h-[210px] max-h-72 overflow-y-auto flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-medium text-[#85948C]">
                  Live transcript
                </p>
                {combinedTranscript &&
                  !isActiveStream &&
                  status !== "verifying" && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-[32px] px-2 text-xs font-medium text-[#B4C0B9] hover:text-[#F4F6F5] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
              </div>

              {combinedTranscript ? (
                <p className="text-base sm:text-lg text-[#F4F6F5] leading-relaxed">
                  {renderHighlightedTranscript(finalTranscript)}
                  {interimTranscript && (
                    <span className="text-[#85948C] italic">
                      {" "}
                      {interimTranscript}
                    </span>
                  )}
                </p>
              ) : (
                <p className="text-sm sm:text-base text-[#85948C] leading-relaxed">
                  Spoken words appear here in real time. Manipulation phrases
                  (like fake CBI claims, secrecy orders, or RBI verification
                  accounts) highlight automatically.
                </p>
              )}
            </div>

            {/* Row 3: Verdict / Error / Quiet Golden Rule Bar */}
            {status === "verdict_safe" && geminiResult ? (
              <div
                role="status"
                className="p-5 sm:px-8 bg-[#071A10] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#041109] bg-[#22C55E] px-2.5 py-1 rounded-md font-mono-num">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {geminiResult.riskScore}% – Safe / No Scam Detected
                    </span>
                  </p>
                  <p className="text-base font-semibold text-[#F4F6F5]">
                    {geminiResult.plainSummary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : status === "verdict_suspicious" && geminiResult ? (
              <div
                role="alert"
                className="p-5 sm:px-8 bg-[#1F1506] space-y-2.5"
              >
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FCD34D] font-mono-num">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {geminiResult.riskScore}% – Suspicious · Verify With Family
                  </span>
                </p>
                <p className="text-base font-semibold text-[#F4F6F5]">
                  {geminiResult.verdictHeadline} —{" "}
                  <span className="font-normal text-[#A1ADA7]">
                    {geminiResult.plainSummary}
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowFullShield(true)}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Panic Shield</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#111614] border border-[#2A3530] text-[#F4F6F5] text-xs font-semibold cursor-pointer"
                  >
                    Listen Again
                  </button>
                </div>
              </div>
            ) : errorMessage ? (
              <div
                role="alert"
                className="p-5 sm:px-8 bg-[#1D090A] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <p className="text-sm text-[#FCA5A5] leading-relaxed">
                  {errorMessage}
                </p>
                {combinedTranscript.length >= 15 && !isActiveStream && (
                  <button
                    type="button"
                    onClick={() =>
                      void verifyWithGemini(combinedTranscript, true)
                    }
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Check Again
                  </button>
                )}
              </div>
            ) : (
              <div className="px-6 py-4 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#B4C0B9]">
                <div className="flex items-center gap-2.5">
                  <PhoneOff
                    className="w-4 h-4 text-[#EF4444] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Feeling scared or rushed?{" "}
                    <strong className="text-[#F4F6F5]">
                      Cut the call right now. Do not speak.
                    </strong>
                  </span>
                </div>
                {onOpenInstantPanic && (
                  <button
                    type="button"
                    onClick={() => {
                      stopRecognition();
                      clearDemoTimers();
                      stopSpeaking();
                      onOpenInstantPanic();
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1D090A] hover:bg-[#2E0F11] border border-[#7F1D1D] text-[#FCA5A5] text-xs font-semibold whitespace-nowrap self-start sm:self-auto transition-colors cursor-pointer"
                  >
                    Open Panic Shield
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Browser Note */}
      <p className="text-xs text-[#85948C] text-center max-w-2xl mx-auto leading-relaxed">
        Browser privacy blocks tapping inside cellular calls on the same phone —
        use speakerphone near another device, or during laptop Skype/WhatsApp
        calls.
      </p>
    </div>
  );
}
