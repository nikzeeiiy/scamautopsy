import { useMemo, useState } from 'react';
import { buildComplaintDraft } from '../engine/index.ts';
import type { ForensicReport } from '../engine/types.ts';

interface ComplaintDrawerProps {
  report: ForensicReport;
  onClose: () => void;
}

type DraftTab = 'official' | 'bank' | 'family';

export function ComplaintDrawer({ report, onClose }: ComplaintDrawerProps) {
  const [activeTab, setActiveTab] = useState<DraftTab>('official');
  const [redactPii, setRedactPii] = useState(true);
  const [copied, setCopied] = useState(false);

  const draft = useMemo(
    () => buildComplaintDraft(report, redactPii),
    [report, redactPii],
  );

  const activeText =
    activeTab === 'official'
      ? `Subject: ${draft.subject}\n\n${draft.formalReport}`
      : activeTab === 'bank'
        ? draft.bankFreezeNote
        : draft.familyAlertMessage;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload() {
    const blob = new Blob([activeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scamautopsy-${activeTab}-${report.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="overlay-backdrop"
      id="complaint-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel" id="complaint-drawer">
        <div className="sheet-header">
          <div>
            <h2 className="sheet-title" id="complaint-drawer-title">
              Complaint &amp; alert draft
            </h2>
            <p className="sheet-subtitle">
              {draft.portalName} · {draft.helpline}
            </p>
          </div>
          <button
            id="complaint-close-btn"
            type="button"
            className="link-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="sheet-tabs" role="tablist" aria-label="Draft type">
          <button
            id="draft-tab-official"
            type="button"
            role="tab"
            aria-selected={activeTab === 'official'}
            className={`sheet-tab${activeTab === 'official' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('official')}
          >
            Official report
          </button>
          <button
            id="draft-tab-bank"
            type="button"
            role="tab"
            aria-selected={activeTab === 'bank'}
            className={`sheet-tab${activeTab === 'bank' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('bank')}
          >
            Bank note
          </button>
          <button
            id="draft-tab-family"
            type="button"
            role="tab"
            aria-selected={activeTab === 'family'}
            className={`sheet-tab${activeTab === 'family' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('family')}
          >
            Family alert
          </button>
        </div>

        <div className="sheet-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 }}>
            <label className="check-toggle" htmlFor="complaint-redact-toggle">
              <input
                id="complaint-redact-toggle"
                type="checkbox"
                checked={redactPii}
                onChange={(e) => setRedactPii(e.target.checked)}
              />
              Hide personal info
            </label>
            {draft.portalUrl.startsWith('https://') && (
              <a
                id="complaint-portal-link"
                className="link-btn"
                href={draft.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open portal
              </a>
            )}
          </div>

          <textarea
            id="complaint-draft-textarea"
            className="draft-textarea"
            aria-label="Draft text"
            value={activeText}
            readOnly
          />
        </div>

        <div className="sheet-footer">
          <button
            id="complaint-copy-btn"
            type="button"
            className="btn btn-primary"
            onClick={handleCopy}
          >
            {copied ? 'Draft copied' : 'Copy draft'}
          </button>
          <button
            id="complaint-download-btn"
            type="button"
            className="btn"
            onClick={handleDownload}
          >
            Download .txt
          </button>
        </div>
      </div>
    </div>
  );
}
