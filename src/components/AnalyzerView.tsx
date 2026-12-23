import { useMemo, useRef, useState } from 'react';
import {
  getJurisdictionOptions,
  runAiEnrichment,
  SAMPLE_CASES,
  TACTIC_META,
} from '../engine/index.ts';
import type {
  AiConfig,
  AiEnrichmentResult,
  AnalysisOptions,
  ForensicReport,
  Jurisdiction,
  SampleCase,
} from '../engine/types.ts';
import { HighlightedTranscript } from './HighlightedTranscript.tsx';
import { UrlLabPanel } from './UrlLabPanel.tsx';

interface AnalyzerViewProps {
  message: string;
  sender: string;
  channel: NonNullable<AnalysisOptions['channel']>;
  jurisdiction: Jurisdiction;
  selectedSampleId: string | null;
  report: ForensicReport | null;
  aiConfig: AiConfig;
  onChangeMessage: (val: string) => void;
  onChangeSender: (val: string) => void;
  onChangeChannel: (val: NonNullable<AnalysisOptions['channel']>) => void;
  onChangeJurisdiction: (val: Jurisdiction) => void;
  onSelectSample: (sample: SampleCase) => void;
  onClearAll: () => void;
  onRunAnalysis: () => void;
  onOpenComplaint: () => void;
  onOpenWarningCard: () => void;
  onOpenAiModal: () => void;
}

const RISK_BAR_COLOR = {
  low: 'var(--risk-low)',
  guarded: 'var(--risk-guarded)',
  elevated: 'var(--risk-elevated)',
  high: 'var(--risk-high)',
  critical: 'var(--risk-critical)',
} as const;

const EXAMPLE_LABELS: Array<{ id: string; label: string }> = [
  { id: 'digital-arrest', label: 'Digital arrest call' },
  { id: 'upi-qr', label: 'QR refund text' },
  { id: 'bank-kyc', label: 'Fake SBI link' },
  { id: 'fake-job', label: 'Part-time job' },
  { id: 'electricity-sms', label: 'Power cut notice' },
  { id: 'benign-bank-otp', label: 'Legit bank OTP' },
];

function isSafeHttpsUrl(raw?: string): raw is string {
  if (!raw) return false;
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export function AnalyzerView({
  message,
  sender,
  jurisdiction,
  selectedSampleId,
  report,
  aiConfig,
  onChangeMessage,
  onChangeSender,
  onChangeJurisdiction,
  onSelectSample,
  onClearAll,
  onRunAnalysis,
  onOpenComplaint,
  onOpenWarningCard,
  onOpenAiModal,
}: AnalyzerViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [redactMode, setRedactMode] = useState(false);
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiState, setAiState] = useState<{
    reportId: string;
    result: AiEnrichmentResult;
  } | null>(null);

  const jurisdictionOptions = useMemo(() => getJurisdictionOptions(), []);
  const quickExamples = useMemo(
    () =>
      EXAMPLE_LABELS.map((item) => {
        const sample = SAMPLE_CASES.find((s) => s.id === item.id);
        return sample ? { sample, label: item.label } : null;
      }).filter((x): x is { sample: SampleCase; label: string } => x !== null),
    [],
  );

  const aiResult = report && aiState?.reportId === report.id ? aiState.result : null;
  const maxTacticWeight = useMemo(
    () => Math.max(1, ...(report?.tactics.map((t) => t.totalWeight) ?? [1])),
    [report],
  );

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onChangeMessage(text);
    } catch {
      // Clipboard read may be denied by the browser
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeMessage(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleRunAiSecondOpinion() {
    if (!report) return;
    if (aiConfig.provider === 'none') {
      onOpenAiModal();
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await runAiEnrichment(report, aiConfig);
      setAiState({ reportId: report.id, result: res });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setAiLoading(false);
    }
  }

  function toggleAction(key: string) {
    setCheckedActions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div id="analyzer-view">
      <div className="page-head">
        <h1 className="page-title">Check a suspicious message</h1>
        <p className="page-desc">
          Paste a text, email, or link to spot pressure tactics and fake domains. Your text stays in this browser tab.
        </p>
      </div>

      <section className="composer" aria-label="Message input">
        <label htmlFor="message-input" className="sr-only">
          Message, link, or call transcript
        </label>
        <textarea
          id="message-input"
          className="composer-textarea"
          placeholder="Paste the message, email, or call transcript here"
          value={message}
          onChange={(e) => onChangeMessage(e.target.value)}
        />

        <div className="composer-meta-row">
          <div className="inline-links">
            <button id="composer-paste-btn" type="button" className="link-btn" onClick={handlePaste}>
              Paste
            </button>
            <button
              id="composer-upload-btn"
              type="button"
              className="link-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload .txt
            </button>
            <input
              ref={fileInputRef}
              id="composer-file-input"
              type="file"
              accept=".txt,text/plain"
              className="sr-only"
              onChange={handleFileChange}
            />
            {message && (
              <button id="composer-clear-btn" type="button" className="link-btn" onClick={onClearAll}>
                Clear
              </button>
            )}
          </div>
          <span>Ctrl+Enter to check</span>
        </div>

        <div className="composer-controls">
          <label htmlFor="jurisdiction-select" className="sr-only">
            Country or region
          </label>
          <select
            id="jurisdiction-select"
            className="select"
            value={jurisdiction}
            onChange={(e) => onChangeJurisdiction(e.target.value as Jurisdiction)}
          >
            {jurisdictionOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label htmlFor="sender-input" className="sr-only">
            Sender number or email (optional)
          </label>
          <input
            id="sender-input"
            type="text"
            className="input"
            placeholder="Sender number or email (optional)"
            value={sender}
            onChange={(e) => onChangeSender(e.target.value)}
          />

          <button
            id="run-autopsy-btn"
            type="button"
            className="btn btn-primary"
            disabled={!message.trim()}
            onClick={onRunAnalysis}
          >
            Check message
          </button>
        </div>

        <div className="examples-row" aria-label="Example messages">
          <span>Examples:</span>
          {quickExamples.map(({ sample, label }) => (
            <button
              key={sample.id}
              id={`sample-pill-${sample.id}`}
              type="button"
              className={`link-btn${selectedSampleId === sample.id ? ' is-active' : ''}`}
              onClick={() => {
                setRedactMode(false);
                setAiError(null);
                onSelectSample(sample);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {!report ? (
        <div className="empty-hint" id="empty-state">
          Paste a message above or pick an example to see flagged phrases, link checks, and reporting numbers.
        </div>
      ) : (
        <article className="result" id="forensic-dossier" aria-live="polite">
          <div>
            <h2 className="verdict-heading" id="verdict-title">
              {report.primaryCategoryLabel}{' '}
              <span className={`verdict-score-inline risk-${report.riskLevel}`} id="verdict-score">
                ({report.riskScore} of 100)
              </span>
            </h2>
            <p className="verdict-summary" id="verdict-summary">
              {report.verdictSummary}
            </p>
          </div>

          <div
            className="risk-bar"
            role="progressbar"
            aria-label="Risk score"
            aria-valuenow={report.riskScore}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="risk-bar-fill"
              style={{
                width: `${Math.max(report.riskScore, 2)}%`,
                background: RISK_BAR_COLOR[report.riskLevel],
              }}
            />
          </div>

          <div className="action-row">
            <button
              id="action-complaint-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenComplaint}
            >
              Complaint draft
            </button>
            <button
              id="action-warning-card-btn"
              type="button"
              className="btn btn-sm"
              onClick={onOpenWarningCard}
            >
              Warning image
            </button>
            <button
              id="action-print-btn"
              type="button"
              className="link-btn"
              onClick={() => window.print()}
            >
              Print
            </button>
            {aiConfig.provider !== 'none' && (
              <button
                id="action-ai-btn"
                type="button"
                className="link-btn"
                disabled={aiLoading}
                onClick={handleRunAiSecondOpinion}
              >
                {aiLoading ? 'Asking AI...' : `Ask ${aiConfig.provider}`}
              </button>
            )}
          </div>

          {aiError && (
            <div className="ai-error" style={{ marginTop: 14 }} role="alert">
              {aiError}
            </div>
          )}

          {aiResult && (
            <section className="section" aria-label="AI second opinion">
              <div className="section-head">
                <h3 className="section-title">Second opinion from {aiResult.provider}</h3>
              </div>
              <div className="ai-box">
                <p style={{ margin: '0 0 8px' }}>{aiResult.summary}</p>
                {aiResult.subtlePatterns.length > 0 && (
                  <ul className="trap-list" style={{ marginBottom: 8 }}>
                    {aiResult.subtlePatterns.map((p, idx) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                )}
                {aiResult.suggestedReply && (
                  <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 14 }}>
                    Suggested reply: “{aiResult.suggestedReply}”
                  </p>
                )}
              </div>
            </section>
          )}

          <section className="section" aria-label="Highlighted message">
            <HighlightedTranscript
              report={report}
              redactMode={redactMode}
              onToggleRedact={() => setRedactMode((v) => !v)}
              idPrefix="lab"
            />
          </section>

          {report.paymentSignals.length > 0 && (
            <section className="section" id="payment-signals-section" aria-label="High-risk requests">
              <div className="section-head">
                <h3 className="section-title">High-risk requests</h3>
              </div>
              <ul className="trap-list">
                {report.paymentSignals.map((sig) => (
                  <li key={sig.id}>
                    <strong>{sig.label}.</strong>{' '}
                    <span className="trap-detail">{sig.explanation}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {report.benignSignals.length > 0 && (
            <section className="section" id="benign-signals-section" aria-label="Reassuring signs">
              <div className="section-head">
                <h3 className="section-title">Signs this looks genuine</h3>
              </div>
              <ul className="trap-list">
                {report.benignSignals.map((sig, idx) => (
                  <li key={idx}>{sig}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="section" id="playbook-section" aria-label="What to do next">
            <div className="section-head">
              <h3 className="section-title">What to do next</h3>
              <span className="section-note">{report.playbook.headline}</span>
            </div>

            <ul className="check-list">
              {report.playbook.immediateActions.map((step, idx) => {
                const key = `${report.id}-act-${idx}`;
                const done = Boolean(checkedActions[key]);
                return (
                  <li key={key}>
                    <label>
                      <input
                        id={`playbook-check-${idx}`}
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleAction(key)}
                      />
                      <span className={done ? 'is-done' : ''}>{step}</span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {report.playbook.neverDo.length > 0 && (
              <>
                <h4 className="subhead">Avoid</h4>
                <ul className="trap-list">
                  {report.playbook.neverDo.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </>
            )}

            {report.playbook.counterQuestions.length > 0 && (
              <details className="quiet-details">
                <summary>Questions to verify safely</summary>
                <div style={{ marginTop: 6 }}>
                  {report.playbook.counterQuestions.map((cq, idx) => (
                    <div className="qa-item" key={idx}>
                      <div>“{cq.question}”</div>
                      <p className="qa-why">{cq.whyItWorks}</p>
                    </div>
                  ))}
                </div>
              </details>
            )}

            <h4 className="subhead">Official reporting</h4>
            <div className="channel-list">
              {report.playbook.officialChannels.map((ch, idx) => (
                <div className="channel-item" key={idx}>
                  <span>
                    <strong>{ch.name}:</strong> {ch.contact}
                  </span>
                  {isSafeHttpsUrl(ch.url) && (
                    <a
                      className="link-btn"
                      href={ch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit site
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>

          {report.urls.length > 0 && (
            <section className="section" id="urls-section" aria-label="Links found">
              <div className="section-head">
                <h3 className="section-title">Links found ({report.urls.length})</h3>
              </div>
              <UrlLabPanel urls={report.urls} />
            </section>
          )}

          {report.tactics.length > 0 && (
            <section className="section" id="tactics-section" aria-label="Pressure tactics">
              <div className="section-head">
                <h3 className="section-title">Pressure tactics</h3>
                <span className="section-note">{report.spans.length} matched phrases</span>
              </div>
              <div className="tactic-list">
                {report.tactics.map((item) => {
                  const meta = TACTIC_META[item.tactic];
                  const pct = Math.max(8, Math.round((item.totalWeight / maxTacticWeight) * 100));
                  return (
                    <div className="tactic-item" key={item.tactic}>
                      <span>{meta.label}</span>
                      <div className="tactic-bar-track">
                        <div
                          className="tactic-bar-fill"
                          style={{ width: `${pct}%`, background: meta.color }}
                        />
                      </div>
                      <span className="tactic-count">{item.count}x</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );
}
