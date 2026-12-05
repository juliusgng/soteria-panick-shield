import { useEffect, useState } from "react";
import {
  PhoneOff,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CORE_LEGAL_FACTS,
  type LegalFact,
  type ThreatAnalysisResult,
} from "../data/kavachData";
import { canSpeak, speakCalmly, stopSpeaking } from "../utils/speech";
import { FamilyAlertCard } from "./FamilyAlertCard";

interface PanicShieldViewProps {
  redFlagLabels?: string[];
  legalFacts?: LegalFact[];
  triageSummary?: string;
  geminiResult?: ThreatAnalysisResult | null;
  resetLabel?: string;
  onReset: () => void;
}

export function PanicShieldView({
  redFlagLabels = [],
  legalFacts = CORE_LEGAL_FACTS,
  triageSummary = "",
  geminiResult = null,
  resetLabel = "Start Over / Check Another Call",
  onReset,
}: PanicShieldViewProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"in" | "out">("in");

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setBreathPhase((prev) => (prev === "in" ? "out" : "in"));
    }, 4000);
    return () => window.clearInterval(interval);
  }, []);

  function handleToggleSpeak() {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const script = [
      "Cut the call right now. Do not speak.",
      "Stop and breathe. This is a fake scam. You have done nothing wrong, and you are not under arrest.",
      ...legalFacts.map(
        (f, idx) => `Legal fact ${idx + 1}. ${f.title} ${f.detail}`
      ),
      "Put your phone on Airplane Mode for 2 minutes, then call a family member or dial 1930.",
    ].join(" ");
    setIsSpeaking(true);
    speakCalmly(script, () => setIsSpeaking(false));
  }

  return (
    <div className="space-y-7">
      {/* Giant Unmistakable Red Alert Banner (Zero Reply Scripts) */}
      <div
        role="alert"
        aria-live="assertive"
        className="rounded-3xl bg-[#DC2626] text-white px-6 py-8 sm:px-10 sm:py-10 text-center border border-[#FCA5A5]/40 shadow-[0_0_60px_rgba(220,38,38,0.28)]"
      >
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-black/25 mb-3.5">
          <PhoneOff className="w-7 h-7 text-white" aria-hidden="true" />
        </div>
        <p className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-white">
          CUT THE CALL RIGHT NOW. DO NOT SPEAK.
        </p>
        <p className="mt-3 text-base sm:text-xl text-white/95 font-medium max-w-2xl mx-auto">
          Do not say goodbye, argue, or answer any question. Press the red
          end-call button immediately.
        </p>
      </div>

      {/* Main STOP & BREATHE Panic Shield Card */}
      <div className="rounded-3xl bg-[#0B0E0D]/90 backdrop-blur-md border border-[#1D2421] overflow-hidden divide-y divide-[#1D2421]">
        <div className="bg-[#140809]/95 px-6 py-8 sm:px-10 sm:py-9">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FCA5A5]">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-num">
              {geminiResult
                ? `${geminiResult.riskScore}% Scam Risk · Verified Fake Digital Arrest Pattern`
                : "100% Fake Digital Arrest Scam · You Are Safe"}
            </span>
          </div>

          <h2 className="mt-2.5 font-display text-3xl sm:text-4xl font-bold leading-tight text-[#F4F6F5]">
            STOP &amp; BREATHE: THIS IS A FAKE SCAM
          </h2>

          <p className="mt-3 text-base sm:text-lg text-[#B4C0B9] max-w-3xl leading-relaxed">
            {geminiResult?.plainSummary ||
              "You have done nothing wrong. You are not under arrest."}{" "}
            <span className="text-[#86EFAC] font-medium">
              {breathPhase === "in"
                ? "Breathe in slowly..."
                : "Breathe out slowly..."}
            </span>
          </p>

          {/* Single Large Calm Voice Button */}
          {canSpeak() && (
            <div className="mt-6">
              <button
                type="button"
                onClick={handleToggleSpeak}
                className={`w-full sm:w-auto min-h-[58px] px-7 py-3.5 rounded-2xl text-lg font-display font-bold inline-flex items-center justify-center gap-3 transition-colors cursor-pointer ${
                  isSpeaking
                    ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                    : "bg-[#22C55E] hover:bg-[#16A34A] text-[#041109]"
                }`}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <span>Stop Audio</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <span>Read This Aloud to Me</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <div className="px-6 py-7 sm:px-10 sm:py-9 space-y-8">
          {redFlagLabels.length > 0 && (
            <div className="rounded-2xl bg-[#1D090A] border border-[#7F1D1D] px-5 py-4">
              <p className="text-xs font-semibold text-[#FCA5A5]">
                Scam signs detected on this call
              </p>
              <p className="mt-1 text-sm sm:text-base text-[#F4F6F5] leading-relaxed">
                {redFlagLabels.join("  ·  ")}
              </p>
            </div>
          )}

          {geminiResult && geminiResult.pressureTactics.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F6F5]">
                Manipulation Tricks Caught
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {geminiResult.pressureTactics.map((tactic, idx) => (
                  <div
                    key={`${tactic.name}-${idx}`}
                    className="rounded-2xl bg-[#111614] border border-[#1D2421] p-5"
                  >
                    <p className="text-base font-bold text-[#F4F6F5]">
                      <span className="font-mono-num text-[#86EFAC] mr-2">
                        0{idx + 1}
                      </span>
                      {tactic.name}
                    </p>
                    <p className="mt-1.5 text-sm text-[#B4C0B9] leading-relaxed">
                      {tactic.explanation}
                    </p>
                    {tactic.quotedPhrase && (
                      <p className="mt-3 text-xs sm:text-sm italic text-[#FCA5A5] bg-[#1D090A] border border-[#7F1D1D] rounded-xl px-3.5 py-2">
                        “{tactic.quotedPhrase}”
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="inline-flex items-center gap-2 text-[#86EFAC] mb-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">
                Official Facts Under Indian Law
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold text-[#F4F6F5]">
              3 Reasons This Caller Is Lying
            </h3>

            <ol className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
              {legalFacts.map((fact, idx) => (
                <li
                  key={fact.title}
                  className="rounded-2xl bg-[#071A10] border border-[#14532D] p-5 flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono-num text-xs font-bold text-[#22C55E]">
                      0{idx + 1}
                    </span>
                    <h4 className="mt-2 font-display text-base sm:text-lg font-bold text-[#F4F6F5] leading-snug">
                      {fact.title}
                    </h4>
                    <p className="mt-2 text-sm text-[#B4C0B9] leading-relaxed">
                      {fact.detail}
                    </p>
                  </div>
                  <p className="mt-4 pt-3 border-t border-[#14532D] text-xs font-medium text-[#86EFAC]">
                    {fact.source}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-4 border-t border-[#1D2421] flex justify-start">
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setIsSpeaking(false);
                onReset();
              }}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#2A3530] text-[#F4F6F5] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{resetLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Family Alert & 1930 Action Card */}
      <FamilyAlertCard triageSummary={triageSummary} />
    </div>
  );
}
