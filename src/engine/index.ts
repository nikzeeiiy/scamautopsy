import type { AnalysisOptions, ForensicReport } from './types.ts';
import { analyzeUrls, detectHomoglyphs, extractUrls, levenshteinDistance, shannonEntropy } from './urlForensics.ts';
import { redactPii } from './piiRedactor.ts';
import { analyzeManipulation, CATEGORY_LABELS, TACTIC_META } from './manipulationEngine.ts';
import { buildComplaintDraft, buildVerificationPlaybook, getJurisdictionOptions } from './playbooks.ts';
import { SAMPLE_CASES } from './samples.ts';
import { DEFAULT_AI_CONFIG, runAiEnrichment } from './aiEnricher.ts';

const ENGINE_VERSION = '1.0.0';

function generateReportId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SA-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function analyzeMessage(inputText: string, options: AnalysisOptions = {}): ForensicReport {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const jurisdiction = options.jurisdiction ?? 'IN';
  const channel = options.channel ?? 'sms';
  const sender = options.sender?.trim() || undefined;

  const text = inputText ?? '';
  const urls = analyzeUrls(text);
  const redaction = redactPii(text);
  const analysis = analyzeManipulation(text, urls, sender);
  const playbook = buildVerificationPlaybook(
    analysis.primaryCategory,
    jurisdiction,
    analysis.paymentSignals,
    urls,
  );

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const processingMs = Number(Math.max(0.01, endMs - startMs).toFixed(2));
  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  return {
    id: generateReportId(),
    timestamp: new Date().toISOString(),
    inputText: text,
    ...(sender ? { sender } : {}),
    channel,
    jurisdiction,
    riskScore: analysis.rawRiskScore,
    riskLevel: analysis.riskLevel,
    verdictTitle: analysis.verdictTitle,
    verdictSummary: analysis.verdictSummary,
    primaryCategory: analysis.primaryCategory,
    primaryCategoryLabel: CATEGORY_LABELS[analysis.primaryCategory],
    categories: analysis.categories,
    spans: analysis.spans,
    tactics: analysis.tactics,
    urls,
    paymentSignals: analysis.paymentSignals,
    redaction,
    playbook,
    benignSignals: analysis.benignSignals,
    meta: {
      wordCount,
      charCount: text.length,
      processingMs,
      engineVersion: ENGINE_VERSION,
      localOnly: true,
    },
  };
}

export {
  TACTIC_META,
  CATEGORY_LABELS,
  SAMPLE_CASES,
  buildComplaintDraft,
  buildVerificationPlaybook,
  getJurisdictionOptions,
  runAiEnrichment,
  DEFAULT_AI_CONFIG,
  redactPii,
  analyzeUrls,
  extractUrls,
  shannonEntropy,
  levenshteinDistance,
  detectHomoglyphs,
};

export type {
  AiConfig,
  AiEnrichmentResult,
  AiProvider,
  AnalysisOptions,
  CategoryScore,
  ComplaintDraft,
  EvidenceSpan,
  ForensicReport,
  Jurisdiction,
  ManipulationTactic,
  PaymentSignal,
  PiiItem,
  RedactionResult,
  RiskLevel,
  SampleCase,
  ScamCategory,
  TacticBreakdown,
  TacticMeta,
  UrlFinding,
  VerificationPlaybook,
} from './types.ts';
