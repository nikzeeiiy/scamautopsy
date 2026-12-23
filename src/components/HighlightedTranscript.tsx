import { useMemo, useState } from 'react';
import { TACTIC_META } from '../engine/index.ts';
import type { EvidenceSpan, ForensicReport, ManipulationTactic } from '../engine/types.ts';

interface HighlightedTranscriptProps {
  report: ForensicReport;
  redactMode: boolean;
  onToggleRedact: () => void;
  idPrefix?: string;
  hideHeader?: boolean;
}

const MARK_BG: Record<ManipulationTactic, string> = {
  urgency: 'var(--mark-urgency)',
  authority: 'var(--mark-authority)',
  fear: 'var(--mark-fear)',
  secrecy: 'var(--mark-secrecy)',
  greed: 'var(--mark-greed)',
  advance_fee: 'var(--mark-advance_fee)',
  emotional: 'var(--mark-emotional)',
  technical_trap: 'var(--mark-technical_trap)',
};

const REDACTION_TOKEN_RE =
  /(\[(?:PHONE|EMAIL|UPI_ID|CARD(?:_[0-9A-Za-z*]+)?|ACCOUNT_NO|GOV_ID|OTP_CODE|REDACTED_LINK|URL_REDACTED|NAME)\])/g;

function normalizeSpans(spans: EvidenceSpan[], maxLen: number): EvidenceSpan[] {
  const valid = spans
    .filter((s) => s.start >= 0 && s.end > s.start && s.end <= maxLen)
    .sort((a, b) => a.start - b.start || b.severity - a.severity || b.weight - a.weight);

  const out: EvidenceSpan[] = [];
  let cursor = 0;
  for (const span of valid) {
    if (span.start < cursor) continue;
    out.push(span);
    cursor = span.end;
  }
  return out;
}

export function HighlightedTranscript({
  report,
  redactMode,
  onToggleRedact,
  idPrefix = 'tx',
  hideHeader = false,
}: HighlightedTranscriptProps) {
  const [activeTactic, setActiveTactic] = useState<ManipulationTactic | 'all'>('all');
  const [selectedSpan, setSelectedSpan] = useState<EvidenceSpan | null>(null);

  const cleanSpans = useMemo(
    () => normalizeSpans(report.spans, report.inputText.length),
    [report.spans, report.inputText.length],
  );

  const effectiveTactic = useMemo(() => {
    if (activeTactic === 'all') return 'all';
    return report.tactics.some((t) => t.tactic === activeTactic) ? activeTactic : 'all';
  }, [activeTactic, report.tactics]);

  const effectiveSelectedSpan = useMemo(() => {
    if (!selectedSpan) return null;
    return cleanSpans.find((s) => s.id === selectedSpan.id) ?? null;
  }, [cleanSpans, selectedSpan]);

  const piiCount = report.redaction.items.length;

  function renderRedactedText(text: string) {
    const parts = text.split(REDACTION_TOKEN_RE);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return (
          <span key={`r-${i}`} className="tx-redact">
            {part}
          </span>
        );
      }
      return <span key={`t-${i}`}>{part}</span>;
    });
  }

  function renderHighlightedText() {
    if (cleanSpans.length === 0) return report.inputText;
    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    for (const span of cleanSpans) {
      if (span.start > cursor) {
        nodes.push(
          <span key={`plain-${cursor}`}>{report.inputText.slice(cursor, span.start)}</span>,
        );
      }
      const meta = TACTIC_META[span.tactic];
      const isDimmed = effectiveTactic !== 'all' && span.tactic !== effectiveTactic;
      const isSelected = effectiveSelectedSpan?.id === span.id;

      nodes.push(
        <mark
          key={span.id}
          id={`${idPrefix}-span-${span.id}`}
          role="button"
          tabIndex={isDimmed ? -1 : 0}
          className={`tx-mark${isDimmed ? ' is-dimmed' : ''}${isSelected ? ' is-selected' : ''}`}
          style={{ backgroundColor: MARK_BG[span.tactic] }}
          title={`${meta.label}: ${span.explanation}`}
          onClick={() => {
            if (!isDimmed) setSelectedSpan(isSelected ? null : span);
          }}
          onKeyDown={(e) => {
            if (!isDimmed && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setSelectedSpan(isSelected ? null : span);
            }
          }}
        >
          {report.inputText.slice(span.start, span.end)}
        </mark>,
      );
      cursor = span.end;
    }

    if (cursor < report.inputText.length) {
      nodes.push(<span key={`plain-end`}>{report.inputText.slice(cursor)}</span>);
    }
    return nodes;
  }

  return (
    <div id={`${idPrefix}-transcript-wrap`}>
      {!hideHeader && (
        <div className="section-head">
          <h3 className="section-title">
            Message text
            {cleanSpans.length > 0 && !redactMode && (
              <span className="section-note" style={{ fontWeight: 400, marginLeft: 8 }}>
                Click a highlight to see why
              </span>
            )}
          </h3>
          <label className="check-toggle" htmlFor={`${idPrefix}-redact-toggle`}>
            <input
              id={`${idPrefix}-redact-toggle`}
              type="checkbox"
              checked={redactMode}
              onChange={onToggleRedact}
            />
            Hide personal info{piiCount > 0 ? ` (${piiCount})` : ''}
          </label>
        </div>
      )}

      {!redactMode && report.tactics.length > 1 && (
        <div className="transcript-filters" role="group" aria-label="Filter highlighted tactics">
          <button
            id={`${idPrefix}-filter-all`}
            type="button"
            className={`filter-link${effectiveTactic === 'all' ? ' is-active' : ''}`}
            onClick={() => setActiveTactic('all')}
          >
            All ({cleanSpans.length})
          </button>
          {report.tactics.map((t) => {
            const meta = TACTIC_META[t.tactic];
            return (
              <button
                key={t.tactic}
                id={`${idPrefix}-filter-${t.tactic}`}
                type="button"
                className={`filter-link${effectiveTactic === t.tactic ? ' is-active' : ''}`}
                onClick={() => setActiveTactic(t.tactic)}
              >
                <span className="swatch" style={{ background: meta.color }} aria-hidden="true" />
                {meta.shortLabel} ({t.count})
              </button>
            );
          })}
        </div>
      )}

      <div className="transcript-body" id={`${idPrefix}-transcript-body`}>
        {redactMode ? renderRedactedText(report.redaction.redactedText) : renderHighlightedText()}
      </div>

      {!redactMode && effectiveSelectedSpan && (
        <div className="span-note" id={`${idPrefix}-span-inspector`} role="status">
          <div>
            <strong>{TACTIC_META[effectiveSelectedSpan.tactic].label}</strong>
            <span className="section-note" style={{ marginLeft: 8 }}>
              “{effectiveSelectedSpan.text}”
            </span>
            <p>{effectiveSelectedSpan.explanation}</p>
          </div>
          <button
            id={`${idPrefix}-inspector-close`}
            type="button"
            className="link-btn"
            onClick={() => setSelectedSpan(null)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
