import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  MessageCircle,
  PhoneCall,
  Plane,
  RotateCcw,
  Send,
  Timer,
  Users,
} from "lucide-react";
import { EMERGENCY_MESSAGE_BASE } from "../data/kavachData";

interface FamilyAlertCardProps {
  triageSummary: string;
}

const AIRPLANE_SECONDS = 120;

export function FamilyAlertCard({ triageSummary }: FamilyAlertCardProps) {
  const [includeDetails, setIncludeDetails] = useState(Boolean(triageSummary));
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AIRPLANE_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (triageSummary) {
      setIncludeDetails(true);
    }
  }, [triageSummary]);

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const emergencyMessage =
    includeDetails && triageSummary
      ? `${EMERGENCY_MESSAGE_BASE} (${triageSummary})`
      : EMERGENCY_MESSAGE_BASE;

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(emergencyMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3500);
    } catch {
      const area = document.createElement("textarea");
      area.value = emergencyMessage;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3500);
      } finally {
        document.body.removeChild(area);
      }
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(emergencyMessage)}`;
  const smsUrl = `sms:?body=${encodeURIComponent(emergencyMessage)}`;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${minutes}:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold text-[#86EFAC]">
          Next Steps After Cutting the Call
        </p>
        <h3 className="mt-1 font-display text-2xl font-bold text-[#F4F6F5]">
          Alert Family &amp; Stop Repeat Calls
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: One-Tap Family Alert */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0B0E0D] border border-[#1D2421] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 text-[#F4F6F5]">
              <Users className="w-5 h-5 text-[#22C55E] shrink-0" aria-hidden="true" />
              <h4 className="font-display text-lg sm:text-xl font-bold">
                One-Tap Family Alert
              </h4>
            </div>
            <p className="mt-1.5 text-sm text-[#A1ADA7]">
              Ready-to-send WhatsApp or SMS message:
            </p>

            <div className="mt-3.5 rounded-2xl bg-[#050606] border border-[#1D2421] p-4 sm:p-5">
              <p className="text-base sm:text-lg font-medium text-[#F4F6F5] leading-relaxed">
                “{emergencyMessage}”
              </p>
            </div>

            {triageSummary && (
              <label className="mt-3.5 inline-flex items-center gap-2.5 cursor-pointer text-sm text-[#A1ADA7] min-h-[38px]">
                <input
                  type="checkbox"
                  checked={includeDetails}
                  onChange={(e) => setIncludeDetails(e.target.checked)}
                  className="w-4 h-4 accent-[#22C55E] rounded cursor-pointer"
                />
                <span>Include caller summary ({triageSummary})</span>
              </label>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => void handleCopyMessage()}
              className={`w-full min-h-[54px] px-5 py-3 rounded-2xl text-base font-display font-bold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer ${
                copied
                  ? "bg-[#22C55E] text-[#041109]"
                  : "bg-[#F4F6F5] hover:bg-white text-[#050606]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5 shrink-0 stroke-[3]" aria-hidden="true" />
                  <span>Copied! Paste in WhatsApp or SMS</span>
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Alert My Family — Copy Message</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#071A10] hover:bg-[#0D2E1D] border border-[#14532D] text-[#86EFAC] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <a
                href={smsUrl}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#1D2421] text-[#F4F6F5] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Send SMS</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right: 1930 Helpline + 2-Minute Airplane Mode */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl bg-[#071A10] border border-[#14532D] p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#86EFAC]">
                Free 24/7 National Cyber Helpline
              </p>
              <div className="mt-1.5 flex items-baseline gap-3">
                <span className="font-mono-num text-4xl sm:text-5xl font-bold tracking-tight text-[#F4F6F5]">
                  1930
                </span>
                <span className="text-xs text-[#86EFAC]/80">
                  cybercrime.gov.in
                </span>
              </div>
              <p className="mt-2 text-sm text-[#A1ADA7] leading-relaxed">
                Report the caller’s number. If money was sent, calling{" "}
                <strong className="text-[#F4F6F5]">1930 right away</strong> helps
                banks freeze it.
              </p>
            </div>

            <a
              href="tel:1930"
              className="mt-4 w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#041109] text-sm sm:text-base font-display font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-mono-num">Dial 1930 Now</span>
            </a>
          </div>

          <div className="rounded-3xl bg-[#0B0E0D] border border-[#1D2421] p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#F4F6F5]">
                <Plane className="w-4 h-4 text-[#22C55E] shrink-0" aria-hidden="true" />
                <h4 className="font-display text-base sm:text-lg font-bold">
                  Airplane Mode for 2 Minutes
                </h4>
              </div>
              <p className="mt-1.5 text-sm text-[#A1ADA7] leading-relaxed">
                Blocks repeat intimidation calls so you can catch your breath
                and drink water.
              </p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#1D2421] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#86EFAC]" aria-hidden="true" />
                <span className="font-mono-num text-xl font-bold text-[#F4F6F5]">
                  {secondsLeft === 0 ? "Done" : formattedTime}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) setSecondsLeft(AIRPLANE_SECONDS);
                    setTimerRunning((prev) => !prev);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#2A3530] text-[#F4F6F5] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {timerRunning
                    ? "Pause"
                    : secondsLeft === 0
                    ? "Restart"
                    : "Start 2-Min Break"}
                </button>
                {(timerRunning || secondsLeft < AIRPLANE_SECONDS) && (
                  <button
                    type="button"
                    aria-label="Reset 2-minute timer"
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft(AIRPLANE_SECONDS);
                    }}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#111614] border border-[#2A3530] hover:bg-[#19201D] text-[#A1ADA7] flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
