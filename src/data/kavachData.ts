export interface TriageOption {
  id: string;
  label: string;
  hint: string;
  shortTag: string;
  isBenign?: boolean;
}

export interface TriageStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  multiSelect: boolean;
  options: TriageOption[];
}

export interface LegalFact {
  title: string;
  detail: string;
  source: string;
}

export interface ThreatAnalysisResult {
  riskScore: number;
  riskLevel: "CRITICAL_SCAM" | "HIGH_RISK" | "SUSPICIOUS" | "LIKELY_SAFE";
  verdictHeadline: string;
  plainSummary: string;
  impersonatedAgency: string;
  visualRedFlags: string[];
  pressureTactics: Array<{
    name: string;
    explanation: string;
    quotedPhrase: string;
  }>;
  indianLawFacts: string[];
  immediateAction: string;
}

export const TRIAGE_STEPS: TriageStep[] = [
  {
    stepNumber: 1,
    title: "Who is the caller claiming to be?",
    subtitle: "Tap one button below. You are completely safe.",
    multiSelect: false,
    options: [
      {
        id: "police",
        label: "Police or Crime Branch",
        hint: "e.g., Mumbai Police, Delhi Police, Cyber Cell",
        shortTag: "Fake Police / Crime Branch",
      },
      {
        id: "cbi",
        label: "CBI, ED, or a Court Judge",
        hint: "Wearing a uniform or showing a fake courtroom on video",
        shortTag: "Fake CBI / ED / Court",
      },
      {
        id: "customs",
        label: "Customs, FedEx, or Courier",
        hint: "Saying an airport or international parcel is held up",
        shortTag: "Fake Customs / Courier",
      },
      {
        id: "rbi_trai",
        label: "RBI, My Bank, or TRAI Telecom",
        hint: "Talking about freezing accounts or blocking your SIM",
        shortTag: "Fake RBI / Bank / TRAI",
      },
      {
        id: "other_authority",
        label: "Another officer threatening arrest",
        hint: "Income Tax, Narcotics (NCB), or unknown officer",
        shortTag: "Fake Government Officer",
      },
      {
        id: "normal_caller",
        label: "Family, doctor, delivery, or routine service",
        hint: "No police, CBI, court, or arrest claim",
        shortTag: "Ordinary caller",
        isBenign: true,
      },
    ],
  },
  {
    stepNumber: 2,
    title: "What scary story are they telling you?",
    subtitle: "Tap everything the caller mentioned.",
    multiSelect: true,
    options: [
      {
        id: "parcel",
        label: "A parcel with drugs or illegal items is in my name",
        hint: "Expired passports, MDMA, laptops, or fake courier tracking",
        shortTag: "Illegal parcel in your name",
      },
      {
        id: "laundering",
        label: "My Aadhaar or bank account is linked to money laundering",
        hint: "Claims a criminal opened an account using your ID",
        shortTag: "Aadhaar / money laundering claim",
      },
      {
        id: "sim_block",
        label: "My phone number or SIM will be disconnected in 2 hours",
        hint: "Asked you to press 9 or transferred you to a 'police officer'",
        shortTag: "2-hour SIM disconnection threat",
      },
      {
        id: "warrant",
        label: "An arrest warrant or FIR is already filed against me",
        hint: "Sent a stamped PDF or photo notice on WhatsApp",
        shortTag: "Fake arrest warrant / FIR notice",
      },
      {
        id: "none_story",
        label: "None of these — no crime or threat mentioned",
        hint: "Just checking an ordinary call",
        shortTag: "No threat mentioned",
        isBenign: true,
      },
    ],
  },
  {
    stepNumber: 3,
    title: "What are they telling you to do right now?",
    subtitle: "Tap everything they are pressuring you to do.",
    multiSelect: true,
    options: [
      {
        id: "stay_on_video",
        label: "Stay on Skype or WhatsApp video and not tell anyone",
        hint: "Saying it is a 'national security' secret or 'digital arrest'",
        shortTag: "Stay on video & tell no one",
      },
      {
        id: "transfer_money",
        label: "Transfer money to 'clear my name' or verify funds",
        hint: "Calling it an RBI safe account, refundable deposit, or bail",
        shortTag: "Transfer money for 'verification'",
      },
      {
        id: "share_details",
        label: "Show my Aadhaar, PAN, bank balance, or share an OTP",
        hint: "Asking for FD details, passbook photos, or screen sharing",
        shortTag: "Share ID, bank balance, or OTP",
      },
      {
        id: "lock_room",
        label: "Go into a separate room and lock the door",
        hint: "Stopping you from calling your children, spouse, or lawyer",
        shortTag: "Isolate away from family",
      },
      {
        id: "none_demand",
        label: "None of these — no secrecy, OTP, or money demand",
        hint: "No pressure to stay on video or pay",
        shortTag: "No pressure or payment request",
        isBenign: true,
      },
    ],
  },
];

export const CORE_LEGAL_FACTS: LegalFact[] = [
  {
    title: "Indian Police and CBI NEVER arrest or question anyone on video calls.",
    detail:
      "There is NO such thing as a 'Digital Arrest' under Indian law. Genuine police, CBI, ED, and judges never hold interrogations or court hearings over WhatsApp, Skype, or Zoom.",
    source: "Ministry of Home Affairs (I4C) Public Advisory",
  },
  {
    title: "No genuine agency ever asks for money to 'clear' or 'verify' your name.",
    detail:
      "The RBI, Supreme Court, CBI, and Police do not have 'secret verification accounts' or refundable deposits. Anyone asking you to transfer money or break an FD is a thief.",
    source: "Reserve Bank of India & National Cyber Crime Portal",
  },
  {
    title: "You always have the legal right to cut the call and talk to your family.",
    detail:
      "Real officers never forbid you from calling your children or a lawyer. Fake 'National Security Secrecy' orders are only used so your family cannot warn you.",
    source: "Constitution of India & Criminal Procedure Rights",
  },
];

export function getTailoredLegalFacts(
  callerId: string | null,
  storyIds: string[]
): LegalFact[] {
  const facts = [...CORE_LEGAL_FACTS];

  if (storyIds.includes("sim_block") || callerId === "rbi_trai") {
    facts[2] = {
      title: "TRAI never calls citizens to disconnect SIM cards or connect you to police.",
      detail:
        "If an automated voice warns that your phone will be cut off in 2 hours and asks you to 'Press 9', it is always a scam. Cut the call immediately.",
      source: "TRAI Official Consumer Warning",
    };
  } else if (storyIds.includes("parcel") || callerId === "customs") {
    facts[2] = {
      title: "FedEx and Indian Customs never transfer phone calls to the Police on Skype.",
      detail:
        "Courier companies never put you on a live video call with a 'DCP' or 'CBI officer'. Even if someone misused your Aadhaar, you are never put under video house arrest.",
      source: "Indian Customs & Cyber Crime Helpline 1930",
    };
  }

  return facts;
}

export const EMERGENCY_MESSAGE_BASE =
  "I just got a fake police/digital arrest call. I hung up. Please call me back.";

/* --- Live Speakerphone Listener Trigger Categories (Two-Stage Anti-False-Alarm) --- */

export type TriggerCategory = "Authority" | "Threat" | "Secrecy" | "Money";

interface TriggerGroup {
  category: TriggerCategory;
  phrases: string[];
}

export const CALL_TRIGGER_GROUPS: TriggerGroup[] = [
  {
    category: "Authority",
    phrases: [
      "mumbai police",
      "crime branch",
      "cyber cell",
      "cyber police",
      "cbi",
      "central bureau",
      "enforcement directorate",
      "supreme court",
      "high court",
      "narcotics",
      "customs officer",
      "mumbai customs",
      "fedex",
      "trai",
      "inspector",
      "dcp",
      "rbi",
    ],
  },
  {
    category: "Threat",
    phrases: [
      "digital arrest",
      "arrest warrant",
      "non-bailable",
      "non bailable",
      "money laundering",
      "pmla",
      "mdma",
      "drugs",
      "illegal parcel",
      "expired passports",
      "fir registered",
      "fir filed",
      "police van",
      "disconnected in 2 hours",
      "disconnected within 2 hours",
      "sim will be blocked",
      "account will be frozen",
      "freeze your account",
      "aadhaar",
    ],
  },
  {
    category: "Secrecy",
    phrases: [
      "do not tell",
      "don't tell",
      "tell anyone",
      "not tell your",
      "lock the door",
      "quiet room",
      "stay on video",
      "stay on skype",
      "whatsapp video",
      "skype",
      "do not disconnect",
      "don't disconnect",
      "do not hang up",
      "national security",
      "strictly confidential",
      "secrecy",
    ],
  },
  {
    category: "Money",
    phrases: [
      "transfer money",
      "verification account",
      "safe account",
      "rbi account",
      "clear your name",
      "prove your innocence",
      "refundable",
      "bank balance",
      "fixed deposit",
      "share otp",
      "upi",
      "rtgs",
      "neft",
    ],
  },
];

export const ALL_TRIGGER_PHRASES: string[] = CALL_TRIGGER_GROUPS.flatMap(
  (g) => g.phrases
).sort((a, b) => b.length - a.length);

export interface LocalSignalSummary {
  score: number;
  categoriesHit: TriggerCategory[];
  matchedPhrases: string[];
}

/**
 * Stage 1 local signal check. Intentionally conservative so a single innocent
 * word (like "bank", "rbi", or "aadhaar") never causes a false red alarm.
 */
export function analyzeLocalCallSignals(transcript: string): LocalSignalSummary {
  const lower = transcript.toLowerCase();
  const categoriesHit: TriggerCategory[] = [];
  const matchedPhrases: string[] = [];

  for (const group of CALL_TRIGGER_GROUPS) {
    let hitInGroup = false;
    for (const phrase of group.phrases) {
      if (lower.includes(phrase)) {
        hitInGroup = true;
        if (!matchedPhrases.includes(phrase)) {
          matchedPhrases.push(phrase);
        }
      }
    }
    if (hitInGroup) {
      categoriesHit.push(group.category);
    }
  }

  // Single category alone stays modest until Gemini verifies context
  if (categoriesHit.length === 0) {
    return { score: 0, categoriesHit, matchedPhrases };
  }
  if (categoriesHit.length === 1) {
    const score = Math.min(28, 12 + matchedPhrases.length * 8);
    return { score, categoriesHit, matchedPhrases };
  }
  if (categoriesHit.length === 2) {
    const score = Math.min(68, 42 + matchedPhrases.length * 7);
    return { score, categoriesHit, matchedPhrases };
  }
  if (categoriesHit.length === 3) {
    const score = Math.min(89, 72 + matchedPhrases.length * 4);
    return { score, categoriesHit, matchedPhrases };
  }
  return { score: 96, categoriesHit, matchedPhrases };
}

export const DEMO_SCAM_CALL_LINES: string[] = [
  "Hello, this is Inspector Rajesh Sharma calling from Mumbai Crime Branch and CBI cyber cell.",
  "Your Aadhaar card is linked to a Canara Bank account involved in two crore money laundering under PMLA.",
  "An arrest warrant is issued. You are under digital arrest — stay on WhatsApp video and do not tell your family or lock the door right now.",
  "To clear your name, transfer your bank balance to our RBI verification account immediately. It is refundable in two hours.",
];

export const DEMO_NORMAL_CALL_LINES: string[] = [
  "Hi Mom, it's Rohan. Just letting you know I am leaving the office a little early today.",
  "I picked up the fresh vegetables and your blood pressure medicines from the pharmacy on the way.",
  "I should be home around seven fifteen. No need to rush dinner, see you soon!",
];
