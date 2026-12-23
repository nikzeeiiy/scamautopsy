export type RiskLevel = 'low' | 'guarded' | 'elevated' | 'high' | 'critical';

export type ManipulationTactic =
  | 'urgency'
  | 'authority'
  | 'fear'
  | 'secrecy'
  | 'greed'
  | 'advance_fee'
  | 'emotional'
  | 'technical_trap';

export type ScamCategory =
  | 'digital_arrest'
  | 'upi_qr_trap'
  | 'bank_kyc_phishing'
  | 'job_internship_scam'
  | 'courier_customs'
  | 'utility_disconnect'
  | 'remote_access_takeover'
  | 'investment_crypto'
  | 'rental_advance'
  | 'impersonation_emergency'
  | 'delivery_phishing'
  | 'account_takeover'
  | 'general_social_engineering'
  | 'likely_benign';

export type Jurisdiction = 'IN' | 'US' | 'UK' | 'EU' | 'GLOBAL';

export interface TacticMeta {
  id: ManipulationTactic;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface EvidenceSpan {
  id: string;
  start: number;
  end: number;
  text: string;
  tactic: ManipulationTactic;
  severity: 1 | 2 | 3; // 1 = subtle, 2 = notable, 3 = acute
  ruleId: string;
  explanation: string;
  weight: number;
}

export interface UrlFinding {
  raw: string;
  normalized: string;
  host: string;
  protocol: string;
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  entropy: number;
  flags: Array<{
    code: string;
    label: string;
    severity: 'info' | 'warn' | 'danger';
    detail: string;
    weight: number;
  }>;
  impersonatedBrand?: {
    brand: string;
    officialDomain: string;
    reason: 'typosquat' | 'homoglyph' | 'subdomain_spoof' | 'keyword_lure';
    distance?: number;
  };
  homoglyphs: Array<{
    char: string;
    looksLike: string;
    codePoint: string;
    script: string;
  }>;
}

export interface PiiItem {
  type: 'phone' | 'email' | 'upi' | 'card' | 'account' | 'gov_id' | 'otp' | 'name_hint' | 'url';
  original: string;
  masked: string;
  start: number;
  end: number;
}

export interface RedactionResult {
  redactedText: string;
  items: PiiItem[];
  counts: Record<string, number>;
}

export interface PaymentSignal {
  id: string;
  label: string;
  channel: 'upi_qr' | 'remote_access' | 'otp_pin' | 'crypto' | 'gift_card' | 'wire_advance' | 'apk_sideload' | 'call_redirect';
  severity: 'warn' | 'danger';
  explanation: string;
  weight: number;
  matchedText: string;
}

export interface CategoryScore {
  category: ScamCategory;
  label: string;
  confidence: number; // 0-1
  matchedSignals: string[];
}

export interface TacticBreakdown {
  tactic: ManipulationTactic;
  count: number;
  totalWeight: number;
  maxSeverity: 1 | 2 | 3;
}

export interface VerificationPlaybook {
  headline: string;
  immediateActions: string[];
  counterQuestions: Array<{
    question: string;
    whyItWorks: string;
  }>;
  neverDo: string[];
  officialChannels: Array<{
    name: string;
    contact: string;
    url?: string;
    purpose: string;
  }>;
}

export interface AnalysisOptions {
  jurisdiction?: Jurisdiction;
  sender?: string;
  channel?: 'sms' | 'whatsapp' | 'email' | 'call_script' | 'social' | 'web';
}

export interface ForensicReport {
  id: string;
  timestamp: string;
  inputText: string;
  sender?: string;
  channel: NonNullable<AnalysisOptions['channel']>;
  jurisdiction: Jurisdiction;
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  verdictTitle: string;
  verdictSummary: string;
  primaryCategory: ScamCategory;
  primaryCategoryLabel: string;
  categories: CategoryScore[];
  spans: EvidenceSpan[];
  tactics: TacticBreakdown[];
  urls: UrlFinding[];
  paymentSignals: PaymentSignal[];
  redaction: RedactionResult;
  playbook: VerificationPlaybook;
  benignSignals: string[];
  meta: {
    wordCount: number;
    charCount: number;
    processingMs: number;
    engineVersion: string;
    localOnly: true;
  };
}

export interface SampleCase {
  id: string;
  title: string;
  shortTag: string;
  channel: NonNullable<AnalysisOptions['channel']>;
  sender: string;
  jurisdiction: Jurisdiction;
  isScam: boolean;
  expectedCategory: ScamCategory;
  message: string;
  contextNote: string;
  dojoHint?: string;
  dojoTakeaway?: string;
}

export type AiProvider = 'none' | 'gemini' | 'openai' | 'ollama';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
  ollamaUrl: string;
}

export interface AiEnrichmentResult {
  provider: AiProvider;
  summary: string;
  subtlePatterns: string[];
  suggestedReply: string;
  confidenceNote: string;
  rawModel?: string;
}

export interface ComplaintDraft {
  jurisdiction: Jurisdiction;
  portalName: string;
  portalUrl: string;
  helpline: string;
  subject: string;
  formalReport: string;
  bankFreezeNote: string;
  familyAlertMessage: string;
}
