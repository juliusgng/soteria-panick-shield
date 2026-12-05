import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  FileSearch,
  ListChecks,
  Mic,
  PhoneCall,
  PhoneOff,
  Play,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { CORE_LEGAL_FACTS } from "../data/kavachData";

interface LandingPageProps {
  onOpenCallShield: (mode?: "listen" | "tap", autoDemo?: "scam" | null) => void;
  onOpenNoticeScanner: () => void;
  onOpenInstantPanic: () => void;
}

type PreviewScenario = "scam" | "safe";

const PREVIEW_RING_R = 34;
const PREVIEW_RING_C = 2 * Math.PI * PREVIEW_RING_R;

export function LandingPage({
  onOpenCallShield,
  onOpenNoticeScanner,
  onOpenInstantPanic,
}: LandingPageProps) {
  const [scenario, setScenario] = useState<PreviewScenario>("scam");

  const isScam = scenario === "scam";
  const previewScore = isScam ? 98 : 0;
  const ringOffset =
    PREVIEW_RING_C - (previewScore / 100) * PREVIEW_RING_C;

  return (
    <div className="space-y-20 sm:space-y-28 pb-12">
      {/* 1. HERO SECTION: Proposition + Interactive Two-Stage Proof */}
      <section className="pt-4 sm:pt-10 lg:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left: Primary Editorial Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="text-sm text-[#86EFAC] font-medium">
              India · Digital Arrest Defense · English (en-IN)
            </p>

            <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.35rem)] font-bold text-[#F4F6F5] leading-[1.03] tracking-tight">
              Hang up on fake arrests before panic wins.
            </h1>

            <p className="text-base sm:text-lg text-[#B4C0B9] max-w-xl leading-relaxed">
              Soteria listens to suspicious speakerphone calls, scans fake CBI or
              RBI notices in under 3 seconds, and speaks calm legal facts aloud
              so elderly parents never transfer money under fear.
            </p>

            {/* Primary CTA (1 dominant accent) + quiet secondary */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenCallShield("listen", null)}
                className="min-h-[54px] px-7 py-3.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] font-display text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_32px_rgba(34,197,94,0.22)]"
              >
                <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>I’m on a Scary Call</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenNoticeScanner}
                className="min-h-[54px] px-6 py-3.5 rounded-xl bg-[#0B0E0D]/85 hover:bg-[#111614] border border-[#2A3530] hover:border-[#85948C] text-[#F4F6F5] text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-md"
              >
                <FileSearch className="w-4 h-4 text-[#86EFAC] shrink-0" aria-hidden="true" />
                <span>Check a Notice / Message</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-[#85948C]">
              <button
                type="button"
                onClick={() => onOpenCallShield("listen", "scam")}
                className="text-[#B4C0B9] hover:text-[#86EFAC] inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer underline underline-offset-4 decoration-[#2A3530] hover:decoration-[#22C55E]"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Play 10-second live scam demo</span>
              </button>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span>Zero audio or images saved</span>
            </div>
          </div>

          {/* Right: Live Interactive Anti-False-Alarm Proof Card */}
          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-3xl bg-[#0B0E0D]/82 backdrop-blur-md border border-[#1D2421] flex flex-col justify-between overflow-hidden divide-y divide-[#1D2421]">
              {/* Top Interactive Scenario Switcher */}
              <div className="px-6 py-4 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#85948C]">
                  Interactive preview
                </span>
                <div
                  role="group"
                  aria-label="Preview call type"
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#050606] border border-[#1D2421]"
                >
                  <button
                    type="button"
                    aria-pressed={isScam}
                    onClick={() => setScenario("scam")}
                    className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isScam
                        ? "bg-[#DC2626] text-white"
                        : "text-[#85948C] hover:text-[#F4F6F5]"
                    }`}
                  >
                    Fake CBI Call
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isScam}
                    onClick={() => setScenario("safe")}
                    className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      !isScam
                        ? "bg-[#22C55E] text-[#041109]"
                        : "text-[#85948C] hover:text-[#F4F6F5]"
                    }`}
                  >
                    Normal Call
                  </button>
                </div>
              </div>

              {/* Gauge + Status */}
              <div className="p-6 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[#85948C]">
                    Two-stage verdict
                  </p>
                  <p
                    className={`font-display text-xl font-bold leading-snug ${
                      isScam ? "text-[#FCA5A5]" : "text-[#86EFAC]"
                    }`}
                  >
                    {isScam ? "Fake Digital Arrest" : "Safe · No Scam"}
                  </p>
                  <p className="text-xs text-[#B4C0B9]">
                    {isScam
                      ? "4 of 4 threat categories hit"
                      : "0 threat categories · innocent context"}
                  </p>
                </div>

                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <svg
                    className="w-20 h-20 -rotate-90"
                    viewBox="0 0 80 80"
                    aria-hidden="true"
                  >
                    <circle
                      cx="40"
                      cy="40"
                      r={PREVIEW_RING_R}
                      fill="none"
                      stroke="#1D2421"
                      strokeWidth="5"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={PREVIEW_RING_R}
                      fill="none"
                      stroke={isScam ? "#EF4444" : "#22C55E"}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={PREVIEW_RING_C}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span
                    className={`absolute font-mono-num text-base font-bold ${
                      isScam ? "text-[#FCA5A5]" : "text-[#86EFAC]"
                    }`}
                  >
                    {previewScore}%
                  </span>
                </div>
              </div>

              {/* Transcript Snippet */}
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                {isScam ? (
                  <p className="text-sm sm:text-base text-[#F4F6F5] leading-relaxed">
                    “Calling from{" "}
                    <mark className="bg-[#EF4444]/20 text-[#FCA5A5] border border-[#7F1D1D] px-1.5 py-0.5 rounded font-medium">
                      CBI headquarters
                    </mark>
                    . You are under{" "}
                    <mark className="bg-[#EF4444]/20 text-[#FCA5A5] border border-[#7F1D1D] px-1.5 py-0.5 rounded font-medium">
                      digital arrest
                    </mark>
                    .{" "}
                    <mark className="bg-[#EF4444]/20 text-[#FCA5A5] border border-[#7F1D1D] px-1.5 py-0.5 rounded font-medium">
                      Do not tell your family
                    </mark>{" "}
                    and transfer funds to the{" "}
                    <mark className="bg-[#EF4444]/20 text-[#FCA5A5] border border-[#7F1D1D] px-1.5 py-0.5 rounded font-medium">
                      RBI verification account
                    </mark>
                    .”
                  </p>
                ) : (
                  <p className="text-sm sm:text-base text-[#F4F6F5] leading-relaxed">
                    “Papa, I just drove past the traffic police station near the
                    airport. Did you pick up the courier parcel from Amazon?
                    I’ll reach home for dinner by eight.”
                  </p>
                )}

                {/* 4-Category Anti-False-Alarm Row (unboxed typography) */}
                <div className="pt-3 border-t border-[#1D2421] flex items-center justify-between text-xs font-mono-num">
                  {["Authority", "Threat", "Secrecy", "Money"].map((cat) => (
                    <span
                      key={cat}
                      className={
                        isScam
                          ? "text-[#FCA5A5] font-semibold"
                          : "text-[#85948C]"
                      }
                    >
                      {isScam ? "× " : "· "}
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Footer inside Preview */}
              <div
                className={`px-6 py-3.5 text-xs font-semibold flex items-center justify-between gap-2 ${
                  isScam
                    ? "bg-[#1D090A] text-[#FCA5A5]"
                    : "bg-[#071A10] text-[#86EFAC]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {isScam ? (
                    <>
                      <PhoneOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Cut the call right now. Do not speak.</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Single words never trigger a false alarm.</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Factual Strip Below Hero (Zero fabricated metrics) */}
        <div className="mt-14 pt-8 border-t border-[#1D2421] grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          <div>
            <p className="font-mono-num text-3xl sm:text-4xl font-bold text-[#F4F6F5]">
              0
            </p>
            <p className="mt-1 text-sm text-[#B4C0B9]">
              Legal video-call arrests allowed under Indian law
            </p>
          </div>
          <div>
            <p className="font-mono-num text-3xl sm:text-4xl font-bold text-[#22C55E]">
              1930
            </p>
            <p className="mt-1 text-sm text-[#B4C0B9]">
              National Cybercrime Helpline connected in one tap
            </p>
          </div>
          <div>
            <p className="font-mono-num text-3xl sm:text-4xl font-bold text-[#F4F6F5]">
              &lt; 3s
            </p>
            <p className="mt-1 text-sm text-[#B4C0B9]">
              Multimodal notice &amp; transcript check with auto 10s timeout
            </p>
          </div>
        </div>
      </section>

      {/* 2. CAPABILITIES: Asymmetric Hairline Bento Grid */}
      <section id="how-it-works" className="scroll-mt-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-medium text-[#86EFAC]">How it works</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6F5] leading-tight">
            Built for the exact minute a parent is scared on the phone.
          </h2>
          <p className="text-base text-[#B4C0B9] leading-relaxed">
            No login, no complex menus, and zero reply scripts that keep victims
            talking to fraudsters.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Card 01 — Wide */}
          <div className="lg:col-span-7 rounded-3xl bg-[#0B0E0D]/82 backdrop-blur-md border border-[#1D2421] hover:border-[#2A3530] p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#85948C] font-mono-num">
                <span className="text-[#86EFAC]">01. Live Audio Shield</span>
                <span>Web Speech · en-IN</span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F6F5]">
                Live Speakerphone Listener
              </h3>
              <p className="text-sm sm:text-base text-[#B4C0B9] max-w-lg leading-relaxed">
                Put a scary call on speaker near a laptop or second phone.
                Soteria transcribes speech live, highlights manipulation phrases,
                and checks full context before raising an alarm.
              </p>
            </div>
            <div className="pt-4 border-t border-[#1D2421] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#85948C]">
                Includes built-in Demo Scam &amp; Normal Call tests
              </span>
              <button
                type="button"
                onClick={() => onOpenCallShield("listen", null)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#2A3530] text-[#F4F6F5] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Open Listener</span>
                <ArrowUpRight className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Card 02 — Narrow */}
          <div className="lg:col-span-5 rounded-3xl bg-[#0B0E0D]/82 backdrop-blur-md border border-[#1D2421] hover:border-[#2A3530] p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#85948C] font-mono-num">
                <span className="text-[#86EFAC]">02. Document Scan</span>
                <span>Image &amp; Text</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#F4F6F5]">
                Fake Warrant &amp; Notice Scanner
              </h3>
              <p className="text-sm sm:text-base text-[#B4C0B9] leading-relaxed">
                Upload a WhatsApp arrest warrant, Customs letter, or SMS. Images
                auto-compress to 800px JPEG for fast checks, with a 1-click
                sample fake CBI notice ready to test.
              </p>
            </div>
            <div className="pt-4 border-t border-[#1D2421] flex justify-end">
              <button
                type="button"
                onClick={onOpenNoticeScanner}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#2A3530] text-[#F4F6F5] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Scan a Notice</span>
                <ArrowUpRight className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Card 03 — Narrow */}
          <div className="lg:col-span-5 rounded-3xl bg-[#0B0E0D]/82 backdrop-blur-md border border-[#1D2421] hover:border-[#2A3530] p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#85948C] font-mono-num">
                <span className="text-[#86EFAC]">03. Silent Triage</span>
                <span>3 Questions</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#F4F6F5]">
                3-Step Tap Check
              </h3>
              <p className="text-sm sm:text-base text-[#B4C0B9] leading-relaxed">
                Can’t use the mic right now? Tap who called, what story they
                used, and what they asked for. Honest scoring clearly reports 0%
                safe for normal calls.
              </p>
            </div>
            <div className="pt-4 border-t border-[#1D2421] flex justify-end">
              <button
                type="button"
                onClick={() => onOpenCallShield("tap", null)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#2A3530] text-[#F4F6F5] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ListChecks className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                <span>Start Tap Check</span>
              </button>
            </div>
          </div>

          {/* Card 04 — Wide */}
          <div className="lg:col-span-7 rounded-3xl bg-[#0B0E0D]/82 backdrop-blur-md border border-[#1D2421] hover:border-[#7F1D1D] p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#85948C] font-mono-num">
                <span className="text-[#FCA5A5]">04. Zero Reply Scripts</span>
                <span>en-IN Calm Voice</span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F6F5]">
                Instant Panic Shield &amp; Family Alert
              </h3>
              <p className="text-sm sm:text-base text-[#B4C0B9] max-w-xl leading-relaxed">
                When a scam is caught, Soteria displays an unmistakable red
                hang-up screen, reads calming legal proof aloud at a gentle
                pace, starts a 2-minute Airplane Mode timer, and drafts a
                one-tap WhatsApp or SMS alert for family.
              </p>
            </div>
            <div className="pt-4 border-t border-[#1D2421] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#85948C] inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[#86EFAC]" aria-hidden="true" />
                <span>Slow 0.82× reassuring voice readout</span>
              </span>
              <button
                type="button"
                onClick={onOpenInstantPanic}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1D090A] hover:bg-[#2E0F11] border border-[#7F1D1D] text-[#FCA5A5] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>Preview Panic Shield</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROOF / EVIDENCE: Official Indian Law Facts */}
      <section id="indian-law" className="scroll-mt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-medium text-[#86EFAC]">
              Know the law
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6F5] leading-tight">
              3 facts that break every digital arrest scam.
            </h2>
          </div>
          <p className="text-sm text-[#85948C] max-w-sm">
            Share these three sentences with your parents and grandparents
            before a scammer ever dials them.
          </p>
        </div>

        <ol className="rounded-3xl bg-[#0B0E0D]/82 backdrop-blur-md border border-[#1D2421] divide-y divide-[#1D2421]">
          {CORE_LEGAL_FACTS.map((fact, idx) => (
            <li
              key={fact.title}
              className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
            >
              <div className="md:col-span-4 flex items-baseline gap-3">
                <span className="font-mono-num text-sm font-bold text-[#22C55E] shrink-0">
                  0{idx + 1}.
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F6F5] leading-snug">
                  {fact.title}
                </h3>
              </div>
              <p className="md:col-span-6 text-sm sm:text-base text-[#B4C0B9] leading-relaxed">
                {fact.detail}
              </p>
              <p className="md:col-span-2 text-xs text-[#86EFAC] md:text-right font-medium">
                {fact.source}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. CLOSING CONVERSION BAND */}
      <section className="rounded-3xl bg-[#071A10]/85 backdrop-blur-md border border-[#14532D] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6F5] leading-tight">
            Remember one rule: cut the call right now.
          </h2>
          <p className="text-base text-[#D1FAE5] leading-relaxed">
            Never argue with a caller claiming to be CBI, Police, Customs, or
            RBI. Hang up, open Soteria, and call a family member or 1930.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenCallShield("listen", null)}
            className="min-h-[52px] px-7 py-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] font-display text-base font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Launch Call Shield</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
          <a
            href="tel:1930"
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#050606]/80 hover:bg-[#0B0E0D] border border-[#14532D] text-[#86EFAC] text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap font-mono-num"
          >
            <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Dial 1930</span>
          </a>
        </div>
      </section>
    </div>
  );
}
