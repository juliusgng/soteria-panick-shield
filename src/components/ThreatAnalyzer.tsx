import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  FileWarning,
  ImagePlus,
  Loader2,
  PhoneOff,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { type ThreatAnalysisResult } from "../data/kavachData";
import {
  compressImageFileToJpeg,
  generateSampleFakeCbiNotice,
} from "../utils/sampleWarrantImage";

interface UploadedImage {
  dataUrl: string;
  mimeType: "image/jpeg";
  name: string;
  sizeKb: number;
  width: number;
  height: number;
  isSample?: boolean;
}

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024;
const SCAN_TIMEOUT_MS = 10_000;

export function ThreatAnalyzer() {
  const [inputText, setInputText] = useState("");
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [result, setResult] = useState<ThreatAnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort();
    };
  }, []);

  async function runAnalysis(
    textToAnalyze: string,
    imageToAnalyze: UploadedImage | null
  ) {
    const cleaned = textToAnalyze.trim();
    if (!imageToAnalyze && cleaned.length < 10) {
      setError(
        "Please paste a message, upload a screenshot of the notice, or click the sample fake CBI arrest notice button."
      );
      setTimedOut(false);
      return;
    }

    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      SCAN_TIMEOUT_MS
    );

    setIsLoading(true);
    setError(null);
    setTimedOut(false);
    setResult(null);

    try {
      const payload: {
        text?: string;
        source: "notice";
        image?: { mimeType: string; data: string };
      } = { source: "notice" };

      if (cleaned) {
        payload.text = cleaned;
      }
      if (imageToAnalyze) {
        payload.image = {
          mimeType: imageToAnalyze.mimeType,
          data: imageToAnalyze.dataUrl,
        };
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 504) {
          setTimedOut(true);
        }
        setError(
          data?.error ||
            "We could not complete the live check right now. If someone is threatening arrest on a call, cut the call immediately and dial 1930."
        );
        return;
      }

      setResult(data as ThreatAnalysisResult);
    } catch (err: unknown) {
      const e = err as { name?: string };
      if (e?.name === "AbortError") {
        setTimedOut(true);
        setError(
          "The scan took longer than 10 seconds and was stopped so it wouldn’t hang. Please tap 'Try Again' — and if someone is pressuring you on a call, cut the call right now."
        );
      } else {
        setError(
          "Could not reach the server. Please check your internet connection. Remember: real Indian Police never arrest anyone over video calls."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      setIsLoading(false);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please choose a PNG, JPG, or WebP photo or screenshot.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        "That image is larger than 12 MB. Please choose a smaller screenshot."
      );
      return;
    }

    setIsCompressing(true);
    setError(null);
    setTimedOut(false);
    setResult(null);

    try {
      const compressed = await compressImageFileToJpeg(file);
      setUploadedImage({
        ...compressed,
        name: file.name,
      });
    } catch {
      setError(
        "Could not prepare that image file. Please try another screenshot."
      );
    } finally {
      setIsCompressing(false);
    }
  }

  function handleTrySampleCbiNotice() {
    const sample = generateSampleFakeCbiNotice();
    if (!sample) {
      setError("Could not load the sample image in this browser.");
      return;
    }
    const sampleImg: UploadedImage = {
      ...sample,
      name: "cbi-whatsapp-warrant-sample.jpg",
      isSample: true,
    };
    setInputText("");
    setUploadedImage(sampleImg);
    void runAnalysis("", sampleImg);
  }

  function handleRemoveImage() {
    activeControllerRef.current?.abort();
    setUploadedImage(null);
    setTimedOut(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleClearAll() {
    activeControllerRef.current?.abort();
    setInputText("");
    setUploadedImage(null);
    setResult(null);
    setError(null);
    setTimedOut(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function getRiskVisuals(level: ThreatAnalysisResult["riskLevel"]) {
    switch (level) {
      case "CRITICAL_SCAM":
        return {
          label: "100% SCAM ALERT — FAKE NOTICE",
          bannerBg: "bg-[#1D090A] border-b border-[#7F1D1D]",
          badgeBg: "bg-[#DC2626] text-white",
          barColor: "bg-[#DC2626]",
          softBg: "bg-[#1D090A]",
          border: "border-[#7F1D1D]",
          textColor: "text-[#FCA5A5]",
          Icon: ShieldAlert,
        };
      case "HIGH_RISK":
        return {
          label: "HIGH SCAM RISK — DO NOT PAY",
          bannerBg: "bg-[#1D090A] border-b border-[#7F1D1D]",
          badgeBg: "bg-[#DC2626] text-white",
          barColor: "bg-[#DC2626]",
          softBg: "bg-[#1D090A]",
          border: "border-[#7F1D1D]",
          textColor: "text-[#FCA5A5]",
          Icon: ShieldAlert,
        };
      case "SUSPICIOUS":
        return {
          label: "SUSPICIOUS — VERIFY WITH FAMILY",
          bannerBg: "bg-[#1F1506] border-b border-[#78350F]",
          badgeBg: "bg-[#F59E0B] text-[#050606]",
          barColor: "bg-[#F59E0B]",
          softBg: "bg-[#1F1506]",
          border: "border-[#78350F]",
          textColor: "text-[#FCD34D]",
          Icon: AlertTriangle,
        };
      case "LIKELY_SAFE":
        return {
          label: "0% – Safe / No Scam Detected",
          bannerBg: "bg-[#071A10] border-b border-[#14532D]",
          badgeBg: "bg-[#22C55E] text-[#041109]",
          barColor: "bg-[#22C55E]",
          softBg: "bg-[#071A10]",
          border: "border-[#14532D]",
          textColor: "text-[#86EFAC]",
          Icon: ShieldCheck,
        };
    }
  }

  return (
    <div className="space-y-5">
      {/* Compact Header Row + 1-Click Sample CBI CTA */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#86EFAC]">
            Document &amp; message scanner · Auto-compressed 800px JPEG
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#F4F6F5] leading-tight tracking-tight">
            Check a Suspicious Notice or Message
          </h1>
        </div>
        <button
          type="button"
          disabled={isLoading}
          onClick={handleTrySampleCbiNotice}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B0E0D]/85 backdrop-blur-md hover:bg-[#19201D] border border-[#2A3530] hover:border-[#22C55E] disabled:opacity-60 text-[#F4F6F5] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
        >
          Test Sample Fake CBI Notice
        </button>
      </div>

      {/* Main Input Card: Side-by-Side Upload & Paste on Desktop */}
      <div className="rounded-3xl bg-[#0B0E0D]/85 backdrop-blur-md border border-[#1D2421] p-5 sm:p-7 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Image Uploader */}
          <div className="flex flex-col">
            <p className="text-sm font-semibold text-[#F4F6F5] mb-2.5">
              <span className="font-mono-num text-[#86EFAC] mr-1.5">01</span>
              Upload Warrant / Screenshot (optional)
            </p>
            <input
              ref={fileInputRef}
              id="notice-image-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />

            {!uploadedImage ? (
              <label
                htmlFor="notice-image-upload"
                className="flex-1 flex flex-col items-center justify-center gap-3 min-h-[180px] px-5 py-6 rounded-2xl border border-dashed border-[#2A3530] bg-[#050606] hover:border-[#22C55E] hover:bg-[#071A10]/40 transition-colors cursor-pointer text-center"
              >
                {isCompressing ? (
                  <>
                    <Loader2
                      className="w-7 h-7 text-[#22C55E] animate-spin shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-base font-semibold text-[#F4F6F5]">
                        Optimizing image for fast scan...
                      </span>
                      <span className="block text-xs sm:text-sm text-[#A1ADA7] font-mono-num mt-0.5">
                        Resizing to max 800px JPEG
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-11 h-11 rounded-xl bg-[#111614] border border-[#1D2421] flex items-center justify-center">
                      <ImagePlus
                        className="w-5 h-5 text-[#86EFAC]"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <span className="block font-display text-base font-semibold text-[#F4F6F5]">
                        Tap to Upload Screenshot
                      </span>
                      <span className="block text-xs sm:text-sm text-[#85948C] mt-0.5">
                        JPG, PNG, or WebP · Auto-compressed
                      </span>
                    </div>
                  </>
                )}
              </label>
            ) : (
              <div className="flex-1 rounded-2xl bg-[#050606] border border-[#2A3530] p-4 flex items-start gap-4">
                <img
                  src={uploadedImage.dataUrl}
                  alt={
                    uploadedImage.isSample
                      ? "Demo sample fake CBI arrest warrant image"
                      : "Uploaded suspicious notice screenshot"
                  }
                  className="w-28 sm:w-32 max-h-40 object-contain rounded-xl border border-[#1D2421] bg-white shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-semibold text-[#86EFAC]">
                    {uploadedImage.isSample
                      ? "Demo fake CBI notice loaded"
                      : "Compressed & ready"}
                  </p>
                  <p className="text-sm font-semibold text-[#F4F6F5] truncate">
                    {uploadedImage.name}
                  </p>
                  <p className="text-xs text-[#85948C] font-mono-num">
                    JPEG · {uploadedImage.width}×{uploadedImage.height}px ·{" "}
                    {uploadedImage.sizeKb} KB
                  </p>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleRemoveImage}
                    className="mt-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#1D090A] hover:bg-[#2E0F11] border border-[#7F1D1D] text-[#FCA5A5] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Text Paste Area */}
          <div className="flex flex-col">
            <label
              htmlFor="scam-text-input"
              className="block text-sm font-semibold text-[#F4F6F5] mb-2.5"
            >
              <span className="font-mono-num text-[#86EFAC] mr-1.5">02</span>
              Or Paste Suspicious Message / Notice Text
            </label>
            <textarea
              id="scam-text-input"
              rows={6}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste a WhatsApp message, SMS, email, or notice text here..."
              className="flex-1 w-full min-h-[180px] rounded-2xl bg-[#050606] border border-[#1D2421] focus:border-[#22C55E] focus:outline-none p-4 text-sm sm:text-base text-[#F4F6F5] placeholder:text-[#85948C] leading-relaxed resize-y transition-colors"
            />
          </div>
        </div>

        {/* Submit & Clear Buttons */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              disabled={isLoading || isCompressing}
              onClick={() => void runAnalysis(inputText, uploadedImage)}
              className="min-h-[52px] px-7 py-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] disabled:opacity-60 text-[#041109] text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2
                    className="w-5 h-5 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <FileWarning className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Check Now</span>
                </>
              )}
            </button>

            {(inputText.length > 0 || uploadedImage !== null) && !isLoading && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[52px] px-5 py-3 rounded-xl bg-[#111614] hover:bg-[#19201D] border border-[#1D2421] hover:border-[#2A3530] text-[#F4F6F5] text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[#85948C]">
            Your text and screenshots are never saved.
          </p>
        </div>

        {/* Clear Loading Progress Message */}
        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl bg-[#071A10] border border-[#14532D] p-5 text-sm sm:text-base text-[#F4F6F5] flex items-start gap-3.5"
          >
            <Loader2
              className="w-5 h-5 text-[#22C55E] animate-spin shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#F4F6F5]">
                Inspecting document seals and threat patterns...
              </p>
              <p className="mt-1 text-[#B4C0B9]">
                Usually finishes in ~1–3 seconds (auto-stops after 10 seconds).
                Do <strong className="text-[#F4F6F5]">not</strong> share any OTP
                or transfer money.
              </p>
            </div>
          </div>
        )}

        {/* Calm Error / Timeout Message */}
        {error && !isLoading && (
          <div
            role="alert"
            className="rounded-2xl bg-[#1D090A] border border-[#7F1D1D] p-5 text-[#FCA5A5] space-y-4"
          >
            <div>
              <p className="font-display text-base sm:text-lg font-bold text-[#F4F6F5]">
                {timedOut
                  ? "Scan timed out after 10 seconds"
                  : "Could not complete the live check"}
              </p>
              <p className="mt-1 text-sm sm:text-base leading-relaxed">
                {error}
              </p>
            </div>
            {(uploadedImage || inputText.trim().length >= 10) && (
              <button
                type="button"
                onClick={() => void runAnalysis(inputText, uploadedImage)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Analysis Result Report (ZERO reply scripts) */}
      {result && !isLoading && (() => {
        const visuals = getRiskVisuals(result.riskLevel);
        const StatusIcon = visuals.Icon;
        const showCutCallBanner = result.riskLevel !== "LIKELY_SAFE";

        return (
          <div className="space-y-5">
            {showCutCallBanner && (
              <div
                role="alert"
                className="rounded-3xl bg-[#DC2626] text-white px-6 py-6 sm:px-10 sm:py-8 text-center border border-[#FCA5A5]/30"
              >
                <div className="inline-flex items-center justify-center gap-3">
                  <PhoneOff
                    className="w-7 h-7 text-white shrink-0 hidden sm:block"
                    aria-hidden="true"
                  />
                  <p className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    CUT THE CALL RIGHT NOW. DO NOT SPEAK.
                  </p>
                </div>
                <p className="mt-2 text-sm sm:text-lg text-white/95 font-medium">
                  Never reply, argue, or explain yourself to a scammer. Block
                  the number and call 1930.
                </p>
              </div>
            )}

            <div
              role="region"
              aria-label="Safety analysis report"
              className="rounded-3xl bg-[#0B0E0D]/88 backdrop-blur-md border border-[#1D2421] overflow-hidden"
            >
              {/* Verdict + Risk Score */}
              <div className={`${visuals.bannerBg} px-6 py-6 sm:px-9 sm:py-8`}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="max-w-2xl">
                    <div
                      className={`inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg font-mono-num ${visuals.badgeBg}`}
                    >
                      <StatusIcon
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {result.riskLevel === "LIKELY_SAFE"
                          ? `${result.riskScore}% – Safe / No Scam Detected`
                          : visuals.label}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#F4F6F5] leading-tight tracking-tight">
                      {result.verdictHeadline}
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-[#D4DCD8] leading-relaxed">
                      {result.plainSummary}
                    </p>
                    {result.impersonatedAgency &&
                      result.impersonatedAgency.toLowerCase() !==
                        "none detected" && (
                        <p className="mt-3 text-sm text-[#FCA5A5] font-semibold">
                          Who they are pretending to be:{" "}
                          {result.impersonatedAgency}
                        </p>
                      )}
                  </div>

                  {/* Scam Risk Score Card */}
                  <div className="rounded-2xl bg-[#050606] border border-[#1D2421] px-6 py-5 min-w-[210px] shrink-0">
                    <p className="text-xs font-medium text-[#85948C]">
                      Scam risk score
                    </p>
                    <p
                      className={`mt-1 text-5xl font-bold font-mono-num tracking-tight ${
                        result.riskScore === 0
                          ? "text-[#22C55E]"
                          : result.riskScore >= 70
                          ? "text-[#EF4444]"
                          : "text-[#F59E0B]"
                      }`}
                    >
                      {result.riskScore}%
                    </p>
                    <div
                      className="mt-3 w-full h-2 rounded-full bg-[#1D2421] overflow-hidden"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full ${visuals.barColor}`}
                        style={{ width: `${result.riskScore}%` }}
                      />
                    </div>
                    <p className={`mt-2 text-xs font-semibold ${visuals.textColor}`}>
                      {result.riskScore === 0
                        ? "Safe / No Scam Detected"
                        : result.riskScore >= 80
                        ? "Do not reply or pay"
                        : result.riskScore >= 40
                        ? "Verify with family first"
                        : "Low threat detected"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Structured Details */}
              <div className="p-6 sm:p-9 space-y-7">
                {result.visualRedFlags.length > 0 && (
                  <div className="rounded-2xl bg-[#1D090A] border border-[#7F1D1D] p-5 sm:p-6 space-y-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#FCA5A5]">
                      Red Flags Spotted Inside the Image
                    </h3>
                    <ul className="space-y-2 text-sm sm:text-base text-[#F4F6F5]">
                      {result.visualRedFlags.map((flag, idx) => (
                        <li key={idx} className="leading-relaxed">
                          <span className="font-mono-num font-bold text-[#EF4444] mr-2">
                            {String(idx + 1).padStart(2, "0")}.
                          </span>
                          {flag}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                  {/* Pressure Tactics */}
                  <div className="lg:col-span-7 space-y-3.5">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F6F5]">
                      Psychological Pressure Tactics Used
                    </h3>
                    {result.pressureTactics.length === 0 ? (
                      <p className="text-sm sm:text-base text-[#B4C0B9] leading-relaxed">
                        No panic or fake arrest pressure tactics were found.
                        Still, never share OTPs or bank passwords with
                        strangers.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {result.pressureTactics.map((tactic, idx) => (
                          <div
                            key={`${tactic.name}-${idx}`}
                            className="rounded-2xl bg-[#111614] border border-[#1D2421] p-4 sm:p-5"
                          >
                            <p className="font-display text-base sm:text-lg font-semibold text-[#F4F6F5]">
                              <span className="font-mono-num text-[#85948C] mr-2 text-sm">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              {tactic.name}
                            </p>
                            <p className="mt-1.5 text-sm sm:text-base text-[#B4C0B9] leading-relaxed">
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
                    )}
                  </div>

                  {/* Right Column: Indian Law Facts + Clear Action */}
                  <div className="lg:col-span-5 space-y-4">
                    {result.indianLawFacts.length > 0 && (
                      <div className="rounded-2xl bg-[#071A10] border border-[#14532D] p-5 sm:p-6 space-y-3">
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#86EFAC]">
                          Indian Law Protects You
                        </h3>
                        <ul className="space-y-2.5 text-sm sm:text-base text-[#D4DCD8]">
                          {result.indianLawFacts.map((fact, idx) => (
                            <li key={idx} className="leading-relaxed">
                              <span className="font-mono-num font-bold text-[#22C55E] mr-2">
                                {String(idx + 1).padStart(2, "0")}.
                              </span>
                              {fact}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div
                      className={`rounded-2xl ${visuals.softBg} border ${visuals.border} p-5 sm:p-6`}
                    >
                      <p className={`text-xs font-semibold ${visuals.textColor}`}>
                        What to do now
                      </p>
                      <p className="mt-1.5 font-display text-base sm:text-lg font-bold text-[#F4F6F5] leading-snug">
                        {result.immediateAction}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
