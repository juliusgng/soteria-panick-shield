import { useEffect, useState } from "react";
import {
  FileSearch,
  ListChecks,
  Mic,
  PhoneCall,
  Shield,
  ShieldAlert,
  Type as TypeIcon,
} from "lucide-react";
import { InteractiveBackground } from "./components/InteractiveBackground";
import { LandingPage } from "./components/LandingPage";
import { LiveCallListener } from "./components/LiveCallListener";
import { PanicShieldView } from "./components/PanicShieldView";
import { ScaryCallTriage } from "./components/ScaryCallTriage";
import { ThreatAnalyzer } from "./components/ThreatAnalyzer";
import { stopSpeaking } from "./utils/speech";

type AppView = "landing" | "app" | "panic";
type ActiveTab = "scary-call" | "check-notice";
type CallMode = "listen" | "tap";

export default function App() {
  const [view, setView] = useState<AppView>("landing");
  const [activeTab, setActiveTab] = useState<ActiveTab>("scary-call");
  const [callMode, setCallMode] = useState<CallMode>("listen");
  const [largeText, setLargeText] = useState(false);
  const [autoDemoNonce, setAutoDemoNonce] = useState(0);
  const [bgTone, setBgTone] = useState<"shield" | "danger">("shield");

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add("text-scale-large");
    } else {
      root.classList.remove("text-scale-large");
    }
    return () => root.classList.remove("text-scale-large");
  }, [largeText]);

  function openLanding(sectionId?: string) {
    stopSpeaking();
    setBgTone("shield");
    setView("landing");
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function openCallShield(
    mode: CallMode = "listen",
    autoDemo: "scam" | null = null
  ) {
    stopSpeaking();
    setBgTone("shield");
    setView("app");
    setActiveTab("scary-call");
    setCallMode(mode);
    if (autoDemo === "scam") {
      setAutoDemoNonce((n) => n + 1);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openNoticeScanner() {
    stopSpeaking();
    setBgTone("shield");
    setView("app");
    setActiveTab("check-notice");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openInstantPanic() {
    stopSpeaking();
    setBgTone("danger");
    setView("panic");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleTabChange(tab: ActiveTab) {
    stopSpeaking();
    setBgTone("shield");
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCallModeChange(mode: CallMode) {
    stopSpeaking();
    setBgTone("shield");
    setCallMode(mode);
  }

  return (
    <div className="relative min-h-screen text-[#F4F6F5] flex flex-col">
      {/* Interactive Reactive Security Dot-Matrix Canvas */}
      <InteractiveBackground
        variant={view === "landing" ? "landing" : "app"}
        tone={view === "panic" ? "danger" : bgTone}
      />

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#050606]/80 backdrop-blur-xl border-b border-[#1D2421]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => openLanding()}
            className="font-display text-xl font-bold tracking-tight text-[#F4F6F5] inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-7 h-7 rounded-lg bg-[#22C55E] text-[#041109] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            </span>
            <span>Soteria</span>
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => openLanding()}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                view === "landing"
                  ? "text-[#F4F6F5] border-[#22C55E]"
                  : "text-[#B4C0B9] border-transparent hover:text-[#F4F6F5]"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => openLanding("how-it-works")}
              className="py-1 text-[#B4C0B9] hover:text-[#F4F6F5] border-b-2 border-transparent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => openLanding("indian-law")}
              className="py-1 text-[#B4C0B9] hover:text-[#F4F6F5] border-b-2 border-transparent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Indian law
            </button>
            <button
              type="button"
              onClick={() => openCallShield("listen", null)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                view === "app" && activeTab === "scary-call"
                  ? "text-[#86EFAC] border-[#22C55E]"
                  : "text-[#B4C0B9] border-transparent hover:text-[#F4F6F5]"
              }`}
            >
              Call Shield
            </button>
            <button
              type="button"
              onClick={openNoticeScanner}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                view === "app" && activeTab === "check-notice"
                  ? "text-[#86EFAC] border-[#22C55E]"
                  : "text-[#B4C0B9] border-transparent hover:text-[#F4F6F5]"
              }`}
            >
              Notice Scanner
            </button>
          </nav>

          {/* Zone 3: Single Crisp Primary Action */}
          <a
            href="tel:1930"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#071A10] hover:bg-[#0D2E1D] border border-[#14532D] text-[#86EFAC] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <PhoneCall className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="font-mono-num">1930</span>
          </a>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-8">
        {view === "landing" && (
          <LandingPage
            onOpenCallShield={openCallShield}
            onOpenNoticeScanner={openNoticeScanner}
            onOpenInstantPanic={openInstantPanic}
          />
        )}

        {view === "panic" && (
          <div className="space-y-4">
            <div className="flex items-center justify-end">
              <button
                type="button"
                aria-pressed={largeText}
                onClick={() => setLargeText((prev) => !prev)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421] hover:border-[#2A3530] text-[#B4C0B9] hover:text-[#F4F6F5] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <TypeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{largeText ? "Normal Text" : "Larger Text"}</span>
              </button>
            </div>
            <PanicShieldView
              triageSummary="Manual emergency panic shield opened during a suspicious call"
              resetLabel="Back to Call Shield"
              onReset={() => openCallShield("listen", null)}
            />
          </div>
        )}

        {view === "app" && (
          <div className="space-y-5">
            {/* Two Clean Top Tabs + Accessible Larger Text Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Soteria safety tools"
                className="grid grid-cols-1 sm:inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421]"
              >
                <button
                  type="button"
                  role="tab"
                  id="tab-scary-call"
                  aria-selected={activeTab === "scary-call"}
                  aria-controls="panel-scary-call"
                  onClick={() => handleTabChange("scary-call")}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === "scary-call"
                      ? "bg-[#22C55E] text-[#041109] font-bold"
                      : "text-[#B4C0B9] hover:text-[#F4F6F5] hover:bg-[#111614]"
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>I’m on a Scary Call</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="tab-check-notice"
                  aria-selected={activeTab === "check-notice"}
                  aria-controls="panel-check-notice"
                  onClick={() => handleTabChange("check-notice")}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === "check-notice"
                      ? "bg-[#22C55E] text-[#041109] font-bold"
                      : "text-[#B4C0B9] hover:text-[#F4F6F5] hover:bg-[#111614]"
                  }`}
                >
                  <FileSearch className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Check a Suspicious Notice / Message</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
                {activeTab === "scary-call" && (
                  <div
                    role="group"
                    aria-label="Call check mode"
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421]"
                  >
                    <button
                      type="button"
                      aria-pressed={callMode === "listen"}
                      onClick={() => handleCallModeChange("listen")}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                        callMode === "listen"
                          ? "bg-[#111614] text-[#F4F6F5] border border-[#2A3530]"
                          : "text-[#85948C] hover:text-[#F4F6F5]"
                      }`}
                    >
                      <Mic
                        className="w-3.5 h-3.5 shrink-0 text-[#22C55E]"
                        aria-hidden="true"
                      />
                      <span>Live Speakerphone</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={callMode === "tap"}
                      onClick={() => handleCallModeChange("tap")}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                        callMode === "tap"
                          ? "bg-[#111614] text-[#F4F6F5] border border-[#2A3530]"
                          : "text-[#85948C] hover:text-[#F4F6F5]"
                      }`}
                    >
                      <ListChecks
                        className="w-3.5 h-3.5 shrink-0 text-[#22C55E]"
                        aria-hidden="true"
                      />
                      <span>3-Step Tap Check</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  aria-pressed={largeText}
                  onClick={() => setLargeText((prev) => !prev)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421] hover:border-[#2A3530] text-[#B4C0B9] hover:text-[#F4F6F5] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <TypeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{largeText ? "Normal Text" : "Larger Text"}</span>
                </button>
              </div>
            </div>

            {/* Active Tab Panel */}
            {activeTab === "scary-call" ? (
              <section
                id="panel-scary-call"
                role="tabpanel"
                aria-labelledby="tab-scary-call"
              >
                {callMode === "listen" ? (
                  <LiveCallListener
                    autoDemoNonce={autoDemoNonce}
                    onThreatToneChange={(isDanger) =>
                      setBgTone(isDanger ? "danger" : "shield")
                    }
                    onOpenInstantPanic={openInstantPanic}
                  />
                ) : (
                  <ScaryCallTriage />
                )}
              </section>
            ) : (
              <section
                id="panel-check-notice"
                role="tabpanel"
                aria-labelledby="tab-check-notice"
              >
                <ThreatAnalyzer />
              </section>
            )}
          </div>
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 border-t border-[#1D2421] bg-[#050606]/75 backdrop-blur-md py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#85948C]">
          <p>
            <span className="text-[#F4F6F5] font-semibold">Soteria</span> ·
            Digital Arrest Panic Shield for families in India
          </p>
          <div className="flex flex-wrap items-center gap-5 font-medium text-[#B4C0B9]">
            <button
              type="button"
              onClick={() => openCallShield("listen", null)}
              className="hover:text-[#86EFAC] transition-colors cursor-pointer"
            >
              Call Shield
            </button>
            <button
              type="button"
              onClick={openNoticeScanner}
              className="hover:text-[#86EFAC] transition-colors cursor-pointer"
            >
              Notice Scanner
            </button>
            <a
              href="tel:1930"
              className="hover:text-[#86EFAC] transition-colors font-mono-num"
            >
              Helpline 1930
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#86EFAC] transition-colors"
            >
              cybercrime.gov.in
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
