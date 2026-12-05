import "dotenv/config";
import express, { type Request, type Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    riskScore: {
      type: Type.INTEGER,
      description:
        "Scam likelihood score from 0 (completely safe) to 100 (certain digital arrest or impersonation scam).",
    },
    riskLevel: {
      type: Type.STRING,
      enum: ["CRITICAL_SCAM", "HIGH_RISK", "SUSPICIOUS", "LIKELY_SAFE"],
      description: "Overall risk classification bucket.",
    },
    verdictHeadline: {
      type: Type.STRING,
      description:
        "Short, calm, plain-English verdict headline (max 10 words) readable by an elderly parent.",
    },
    plainSummary: {
      type: Type.STRING,
      description:
        "2 short, reassuring sentences in simple everyday English explaining why this text or image is or isn't a scam. Zero technical jargon.",
    },
    impersonatedAgency: {
      type: Type.STRING,
      description:
        "The authority or company being impersonated (e.g., 'CBI / Mumbai Crime Branch', 'FedEx & Customs', 'RBI / TRAI'), or 'None detected'.",
    },
    visualRedFlags: {
      type: Type.ARRAY,
      description:
        "If an image/screenshot was uploaded, list 2 to 4 visual forgery clues spotted in the document (e.g., fake stamps, spelling errors, threats of video-call arrest, secrecy warnings). Empty array if text-only or safe.",
      items: {
        type: Type.STRING,
      },
    },
    pressureTactics: {
      type: Type.ARRAY,
      description:
        "2 to 5 psychological manipulation or scam pressure tactics detected in the text or image. Return an empty array if clearly safe.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description:
              "Plain-English tactic name such as 'Artificial Urgency', 'Forced Secrecy & Isolation', 'Fake Government Authority', 'Money Verification Trap', or 'Fear of Public Arrest'.",
          },
          explanation: {
            type: Type.STRING,
            description:
              "1 simple, calm sentence explaining how scammers use this trick to create panic.",
          },
          quotedPhrase: {
            type: Type.STRING,
            description:
              "Short exact snippet (under 18 words) copied from the text or image showing this tactic, or empty string if implied.",
          },
        },
        required: ["name", "explanation", "quotedPhrase"],
      },
    },
    indianLawFacts: {
      type: Type.ARRAY,
      description:
        "2 to 3 clear legal facts in India that directly counter the claims in the message or notice.",
      items: {
        type: Type.STRING,
      },
    },
    immediateAction: {
      type: Type.STRING,
      description:
        "One clear, comforting instruction for what to do next (never advise speaking or arguing with the caller; advise hanging up immediately).",
    },
  },
  required: [
    "riskScore",
    "riskLevel",
    "verdictHeadline",
    "plainSummary",
    "impersonatedAgency",
    "visualRedFlags",
    "pressureTactics",
    "indianLawFacts",
    "immediateAction",
  ],
};

const SYSTEM_INSTRUCTION = `You are Soteria, a calm, reassuring Indian cyber-safety advisor protecting elderly parents and non-tech-savvy citizens from "digital arrest" and government impersonation scams (fake Police, CBI, ED, Customs, RBI, TRAI, Courts, FedEx/DHL).

Analyze the suspicious message, call transcript, OR uploaded image/screenshot of a warrant or notice provided by the user.

Strict Safety & Tone Rules:
- NEVER suggest any reply scripts, sentences to say to the caller, or ways to argue with the scammer. Always reinforce cutting the call immediately without speaking.
- Use very clear, warm, calm, everyday English suitable for a 65+ year old parent in India who may be scared.
- Avoid all technical jargon (no words like "phishing vector", "VoIP spoofing", "OCR artifact", "social engineering heuristic").
- Ground legal facts strictly in real Indian law and government advisories (MHA / I4C / RBI / TRAI):
  1. "Digital arrest" does NOT exist under Indian law. Indian Police, CBI, ED, and Courts never arrest, interrogate, or hold trials over WhatsApp, Skype, or Zoom video calls.
  2. No genuine agency ever demands money transfers to a "safe account", "RBI verification account", or UPI to clear your name or prove innocence.
  3. Genuine arrest warrants or CBI/police notices are NEVER sent over WhatsApp to threaten immediate video-call detention or forbid speaking to your family or lawyer.
  4. TRAI never calls individuals to disconnect SIM cards or ask you to press 9 to speak to police.
- If an image is provided, inspect the wording, letterhead, stamps/seals, demands, and secrecy threats carefully and list plain-English clues in visualRedFlags.
- If the uploaded image or message is completely harmless and benign (such as a normal chat, meme, shopping receipt, food photo, family picture, pet, scenery, or unrelated everyday document with NO fraud, threat, urgency, money demand, or authority impersonation):
  * You MUST return riskScore: 0
  * You MUST return riskLevel: "LIKELY_SAFE"
  * Set verdictHeadline: "Safe — No Scam Detected"
  * Set plainSummary: "No fraud, threat, or impersonation detected in this image." (for images/screenshots) or "No fraud, threat, or impersonation detected in this message." (for text-only)
  * Set impersonatedAgency: "None detected"
  * Set visualRedFlags: [] and pressureTactics: []
  * Set immediateAction: "You are completely safe. No action is needed."`;

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

const GEMINI_TIMEOUT_MS = 10_000;

async function callGeminiFast(
  ai: GoogleGenAI,
  parts: GeminiPart[]
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const requestPromise = ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: ANALYSIS_SCHEMA,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
        abortSignal: controller.signal,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      controller.signal.addEventListener("abort", () => {
        const timeoutErr = new Error("GEMINI_TIMEOUT");
        timeoutErr.name = "AbortError";
        reject(timeoutErr);
      });
    });

    return await Promise.race([requestPromise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const source = req.body?.source === "call" ? "call" : "notice";
    const rawImage = req.body?.image as
      | { mimeType?: unknown; data?: unknown }
      | undefined;

    let imagePart: { inlineData: { mimeType: string; data: string } } | null = null;

    if (rawImage && typeof rawImage.data === "string" && rawImage.data.trim()) {
      const rawMime =
        typeof rawImage.mimeType === "string"
          ? rawImage.mimeType.toLowerCase().trim()
          : "";
      if (!ALLOWED_MIME_TYPES.has(rawMime)) {
        res.status(400).json({
          error:
            "Please upload a PNG, JPG, or WebP screenshot of the suspicious notice.",
        });
        return;
      }
      const normalizedMime = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
      const cleanedBase64 = rawImage.data.replace(/^data:[^;]+;base64,/, "").trim();
      if (cleanedBase64.length > 10_000_000) {
        res.status(400).json({
          error:
            "That image is too large. Please upload a screenshot smaller than 7 MB.",
        });
        return;
      }
      imagePart = {
        inlineData: {
          mimeType: normalizedMime,
          data: cleanedBase64,
        },
      };
    }

    if (!imagePart && rawText.length < 10) {
      res.status(400).json({
        error:
          source === "call"
            ? "Speak a bit more so Soteria can check the call context accurately."
            : "Please paste a message, upload a screenshot of the notice, or tap the sample fake CBI notice button.",
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "The live checker needs a Gemini API key in Settings > Secrets. You can still use the 3-step tap check and dial 1930 right now.",
      });
      return;
    }

    const parts: GeminiPart[] = [];
    if (imagePart) {
      parts.push(imagePart);
    }

    const trimmedText = rawText.slice(0, 8000);
    if (imagePart && trimmedText) {
      parts.push({
        text: `Analyze this uploaded notice/screenshot image together with the accompanying message text for Indian digital arrest or impersonation scam signs:\n\n"""\n${trimmedText}\n"""`,
      });
    } else if (imagePart) {
      parts.push({
        text: "Carefully read all text, stamps, letterheads, seals, and instructions inside this uploaded notice/screenshot image. Determine whether it is a fake Indian Police, CBI, ED, Customs, RBI, Court, or TRAI scam document.",
      });
    } else if (source === "call") {
      parts.push({
        text: `Analyze this live phone call transcript captured via speakerphone for Indian digital arrest, fake police/CBI/customs/TRAI/RBI impersonation, secrecy, or money extortion. Remember: normal everyday calls (family, groceries, delivery, doctor, routine bank reminders without threats/secrecy/money demands) MUST be scored 0% LIKELY_SAFE.\n\n"""\n${trimmedText}\n"""`,
      });
    } else {
      parts.push({
        text: `Analyze this suspicious message, notice, or call script:\n\n"""\n${trimmedText}\n"""`,
      });
    }

    try {
      const response = await callGeminiFast(ai, parts);
      const output = response.text?.trim();
      if (!output) {
        res.status(502).json({
          error:
            "Could not read the analysis response. Please tap 'Try Again'. If you are on a scary call, cut the call immediately.",
        });
        return;
      }

      const parsed = JSON.parse(output);
      const visualRedFlags = Array.isArray(parsed.visualRedFlags)
        ? parsed.visualRedFlags.slice(0, 4)
        : [];
      const pressureTactics = Array.isArray(parsed.pressureTactics)
        ? parsed.pressureTactics
        : [];
      const rawScore = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.riskScore) || 0))
      );
      const isCompletelySafe =
        parsed.riskLevel === "LIKELY_SAFE" &&
        visualRedFlags.length === 0 &&
        pressureTactics.length === 0 &&
        rawScore <= 15;
      const score = isCompletelySafe ? 0 : rawScore;

      res.json({
        riskScore: score,
        riskLevel: parsed.riskLevel,
        verdictHeadline: isCompletelySafe
          ? "Safe — No Scam Detected"
          : String(parsed.verdictHeadline || ""),
        plainSummary: isCompletelySafe
          ? imagePart
            ? "No fraud, threat, or impersonation detected in this image."
            : source === "call"
            ? "No fraud, threat, or impersonation detected in this call."
            : "No fraud, threat, or impersonation detected in this message."
          : String(parsed.plainSummary || ""),
        impersonatedAgency: isCompletelySafe
          ? "None detected"
          : String(parsed.impersonatedAgency || "None detected"),
        visualRedFlags,
        pressureTactics,
        indianLawFacts: Array.isArray(parsed.indianLawFacts)
          ? parsed.indianLawFacts.slice(0, 3)
          : [],
        immediateAction: isCompletelySafe
          ? "You are completely safe. No action is needed."
          : String(
              parsed.immediateAction ||
                "Cut the call right now. Do not speak, do not transfer money, and call a family member."
            ),
      });
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string; name?: string };
      const status = e?.status || 500;
      const msg = e?.message || "";

      if (e?.name === "AbortError" || msg.includes("GEMINI_TIMEOUT")) {
        res.status(504).json({
          error:
            "The scan took longer than 10 seconds and was stopped so it wouldn’t hang. Please tap 'Try Again' — and if someone is threatening arrest on a call, cut the call right now.",
        });
        return;
      }

      if (
        status === 403 ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("API_KEY_INVALID")
      ) {
        res.status(403).json({
          error:
            "The Gemini API key could not be verified. Please check your API key in Settings > Secrets.",
        });
        return;
      }

      if (status === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error:
            "Too many checks right now. Please wait a few seconds and try again — or cut the call immediately if someone is threatening you.",
        });
        return;
      }

      console.error("Gemini /api/analyze error:", err);
      res.status(500).json({
        error:
          "We could not complete the live check right now. If someone is threatening arrest on a call, cut the call immediately and dial 1930.",
      });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Soteria server running at http://localhost:${PORT}`);
  });
}

startServer();
