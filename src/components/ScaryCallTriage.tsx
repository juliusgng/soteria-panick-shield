import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  PhoneOff,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  TRIAGE_STEPS,
  getTailoredLegalFacts,
} from "../data/kavachData";
import { PanicShieldView } from "./PanicShieldView";

type TriageOutcome = "none" | "scam" | "safe";

export function ScaryCallTriage() {
  const [stepIndex, setStepIndex] = useState(0);
  const [callerId, setCallerId] = useState<string | null>(null);
  const [storyIds, setStoryIds] = useState<string[]>([]);
  const [demandIds, setDemandIds] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<TriageOutcome>("none");

  const currentStep = TRIAGE_STEPS[stepIndex];

  const threatLabels = useMemo(() => {
    const labels: string[] = [];
    if (callerId) {
      const opt = TRIAGE_STEPS[0].options.find((o) => o.id === callerId);
      if (opt && !opt.isBenign) labels.push(opt.shortTag);
    }
    for (const id of storyIds) {
      const opt = TRIAGE_STEPS[1].options.find((o) => o.id === id);
      if (opt && !opt.isBenign) labels.push(opt.shortTag);
    }
    for (const id of demandIds) {
      const opt = TRIAGE_STEPS[2].options.find((o) => o.id === id);
      if (opt && !opt.isBenign) labels.push(opt.shortTag);
    }
    return labels;
  }, [callerId, storyIds, demandIds]);

  const legalFacts = useMemo(
    () => getTailoredLegalFacts(callerId, storyIds),
    [callerId, storyIds]
  );

  function evaluateAndFinish(forceScam = false) {
    const hasThreatCaller = Boolean(
      callerId &&
        !TRIAGE_STEPS[0].options.find((o) => o.id === callerId)?.isBenign
    );
    const hasThreatStory = storyIds.some(
      (id) => !TRIAGE_STEPS[1].options.find((o) => o.id === id)?.isBenign
    );
    const hasThreatDemand = demandIds.some(
      (id) => !TRIAGE_STEPS[2].options.find((o) => o.id === id)?.isBenign
    );

    if (forceScam || hasThreatCaller || hasThreatStory || hasThreatDemand) {
      setOutcome("scam");
    } else {
      setOutcome("safe");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOptionTap(optionId: string) {
    const option = currentStep.options.find((o) => o.id === optionId);
    const isBenign = Boolean(option?.isBenign);

    if (stepIndex === 0) {
      setCallerId(optionId);
      setStepIndex(1);
      return;
    }

    if (stepIndex === 1) {
      setStoryIds((prev) => {
        if (isBenign) {
          return prev.includes(optionId) ? [] : [optionId];
        }
        const withoutBenign = prev.filter(
          (id) => !TRIAGE_STEPS[1].options.find((o) => o.id === id)?.isBenign
        );
        return withoutBenign.includes(optionId)
          ? withoutBenign.filter((item) => item !== optionId)
          : [...withoutBenign, optionId];
      });
      return;
    }

    if (stepIndex === 2) {
      setDemandIds((prev) => {
        if (isBenign) {
          return prev.includes(optionId) ? [] : [optionId];
        }
        const withoutBenign = prev.filter(
          (id) => !TRIAGE_STEPS[2].options.find((o) => o.id === id)?.isBenign
        );
        return withoutBenign.includes(optionId)
          ? withoutBenign.filter((item) => item !== optionId)
          : [...withoutBenign, optionId];
      });
    }
  }

  function isSelected(optionId: string): boolean {
    if (stepIndex === 0) return callerId === optionId;
    if (stepIndex === 1) return storyIds.includes(optionId);
    return demandIds.includes(optionId);
  }

  function handleNext() {
    if (stepIndex < TRIAGE_STEPS.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      evaluateAndFinish(false);
    }
  }

  function handleReset() {
    setCallerId(null);
    setStoryIds([]);
    setDemandIds([]);
    setStepIndex(0);
    setOutcome("none");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (outcome === "scam") {
    return (
      <PanicShieldView
        redFlagLabels={threatLabels}
        legalFacts={legalFacts}
        triageSummary={threatLabels.slice(0, 3).join(" — ")}
        resetLabel="Start Over / Check Another Call"
        onReset={handleReset}
      />
    );
  }

  if (outcome === "safe") {
    return (
      <div
        role="status"
        className="rounded-3xl bg-[#071A10] border border-[#14532D] p-7 sm:p-10 space-y-6"
      >
        <div className="inline-flex items-center gap-2 text-sm font-bold text-[#041109] bg-[#22C55E] px-3.5 py-1.5 rounded-lg font-mono-num">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>0% – Safe / No Scam Signs Selected</span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6F5] leading-tight tracking-tight">
          No Digital Arrest Threat Detected
        </h2>

        <p className="text-base sm:text-lg text-[#D1FAE5] max-w-2xl leading-relaxed">
          Based on what you tapped, this call does not show any fake Police,
          CBI, Customs, secrecy, or money-transfer pressure.
        </p>

        <div className="rounded-2xl bg-[#050606]/80 border border-[#14532D] p-5 text-sm sm:text-base text-[#B4C0B9] space-y-1.5">
          <p className="font-semibold text-[#86EFAC]">Quick safety reminder</p>
          <p className="leading-relaxed">
            Even on a normal-sounding call, never share an OTP, Aadhaar photo,
            bank PIN, or transfer money in a hurry. If the caller suddenly turns
            scary, cut the call immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="min-h-[52px] px-6 py-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] text-base font-bold inline-flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Check Another Call</span>
        </button>
      </div>
    );
  }

  const hasSelectionOnCurrentStep =
    stepIndex === 0
      ? callerId !== null
      : stepIndex === 1
      ? storyIds.length > 0
      : demandIds.length > 0;

  return (
    <div className="space-y-5">
      {/* Compact Emergency Strip */}
      <div className="rounded-2xl bg-[#1D090A] border border-[#7F1D1D] text-[#F4F6F5] px-5 py-3.5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-center sm:text-left">
          <PhoneOff
            className="w-5 h-5 text-[#EF4444] shrink-0 hidden sm:block"
            aria-hidden="true"
          />
          <p className="font-display text-base sm:text-lg font-bold tracking-tight text-[#FCA5A5]">
            CUT THE CALL RIGHT NOW. DO NOT SPEAK.
          </p>
        </div>
        <button
          type="button"
          onClick={() => evaluateAndFinish(true)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Panic Shield
        </button>
      </div>

      {/* Focused 3-Step Hairline Triage Card */}
      <div className="rounded-3xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421] p-6 sm:p-9">
        <div className="pb-5 border-b border-[#1D2421] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#86EFAC] font-mono-num">
              Step {currentStep.stepNumber} of {TRIAGE_STEPS.length} · Tap what
              they are saying
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-[#F4F6F5] leading-tight tracking-tight">
              {currentStep.title}
            </h2>
            <p className="mt-1.5 text-base text-[#B4C0B9]">
              {currentStep.subtitle}
            </p>
          </div>
          {threatLabels.length > 0 && (
            <span className="font-mono-num text-xs font-semibold text-[#FCA5A5] bg-[#1D090A] border border-[#7F1D1D] px-3 py-1.5 rounded-lg self-start sm:self-auto whitespace-nowrap">
              {threatLabels.length} red{" "}
              {threatLabels.length === 1 ? "flag" : "flags"} tapped
            </span>
          )}
        </div>

        {/* Step Progress Indicator */}
        <div
          className="grid grid-cols-3 gap-2 mt-5 mb-6"
          aria-label={`Step ${currentStep.stepNumber} of ${TRIAGE_STEPS.length}`}
        >
          {TRIAGE_STEPS.map((s, idx) => (
            <div
              key={s.stepNumber}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= stepIndex
                  ? threatLabels.length > 0
                    ? "bg-[#DC2626]"
                    : "bg-[#22C55E]"
                  : "bg-[#1D2421]"
              }`}
            />
          ))}
        </div>

        {/* Tap-Friendly Option Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {currentStep.options.map((option) => {
            const selected = isSelected(option.id);
            const isBenign = Boolean(option.isBenign);
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleOptionTap(option.id)}
                aria-pressed={selected}
                className={`w-full text-left min-h-[88px] px-5 py-4 rounded-2xl border transition-all flex items-start justify-between gap-4 cursor-pointer active:scale-[0.99] ${
                  selected
                    ? isBenign
                      ? "bg-[#071A10] border-[#22C55E] text-[#F4F6F5]"
                      : "bg-[#1D090A] border-[#DC2626] text-[#F4F6F5]"
                    : "bg-[#050606] border-[#1D2421] text-[#F4F6F5] hover:border-[#2A3530] hover:bg-[#111614]"
                }`}
              >
                <div className="space-y-1">
                  <span className="block font-display text-base sm:text-lg font-semibold leading-snug">
                    {option.label}
                  </span>
                  <span className="block text-sm text-[#B4C0B9] leading-relaxed">
                    {option.hint}
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className={`mt-1 w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? isBenign
                        ? "bg-[#22C55E] border-[#22C55E] text-[#041109]"
                        : "bg-[#DC2626] border-[#DC2626] text-white"
                      : "border-[#2A3530] bg-transparent text-transparent"
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Step Controls */}
        <div className="mt-7 pt-5 border-t border-[#1D2421] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => setStepIndex(stepIndex - 1)}
              className="min-h-[50px] px-5 py-3 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#1D2421] hover:border-[#2A3530] text-[#F4F6F5] font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <p className="text-sm text-[#85948C]">
              Tap any option above to move to Step 2 immediately.
            </p>
          )}

          {stepIndex > 0 && (
            <button
              type="button"
              onClick={handleNext}
              className={`min-h-[52px] px-7 py-3 rounded-xl font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                stepIndex === 2 && threatLabels.length > 0
                  ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                  : "bg-[#22C55E] hover:bg-[#16A34A] text-[#041109]"
              }`}
            >
              <span>
                {stepIndex === 2
                  ? "Show My Result"
                  : hasSelectionOnCurrentStep
                  ? "Next Step"
                  : "Skip Step"}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
