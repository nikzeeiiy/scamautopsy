import { useEffect, useMemo, useRef, useState } from 'react';
import { TACTIC_META } from '../engine/index.ts';
import type { ForensicReport, RiskLevel } from '../engine/types.ts';

interface WarningCardModalProps {
  report: ForensicReport;
  onClose: () => void;
}

const RISK_PALETTE: Record<RiskLevel, { ink: string; bg: string; label: string }> = {
  low: { ink: '#17664A', bg: '#EEF7F3', label: 'Looks safe' },
  guarded: { ink: '#4F631F', bg: '#F2F6E8', label: 'Stay cautious' },
  elevated: { ink: '#8F5200', bg: '#FDF4E6', label: 'Elevated risk' },
  high: { ink: '#B23A18', bg: '#FCEEE9', label: 'High risk' },
  critical: { ink: '#9E1C28', bg: '#FDF3F3', label: 'Critical risk' },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }

  if (current) {
    let finalLine = current;
    if (lines.length === maxLines - 1 && words.length > 0) {
      while (finalLine.length > 3 && ctx.measureText(`${finalLine}...`).width > maxWidth) {
        finalLine = finalLine.slice(0, -1);
      }
      if (finalLine !== current) finalLine = `${finalLine.trim()}...`;
    }
    lines.push(finalLine);
  }

  return lines.slice(0, maxLines);
}

function drawWarningPoster(canvas: HTMLCanvasElement, report: ForensicReport) {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = RISK_PALETTE[report.riskLevel];
  const pad = 76;

  // Daylight civic paper background
  ctx.fillStyle = '#F3F6F9';
  ctx.fillRect(0, 0, W, H);

  // Clean outer frame
  ctx.strokeStyle = '#102030';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.strokeStyle = '#D6DEE6';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Top maritime slate masthead strip
  ctx.fillStyle = '#102030';
  ctx.fillRect(36, 36, W - 72, 96);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('Scam alert summary', pad, 95);

  ctx.fillStyle = '#C5D8EA';
  ctx.font = '600 18px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'right';
  const caseLabel = `CASE ${report.id.slice(0, 11).toUpperCase()}`;
  ctx.fillText(caseLabel, W - pad, 92);
  ctx.textAlign = 'left';

  // Risk Stamp + Score
  let y = 192;
  const stampText = `${palette.label}  ${report.riskScore}/100`;
  ctx.font = '700 26px ui-monospace, Menlo, monospace';
  const stampW = ctx.measureText(stampText).width + 44;

  ctx.fillStyle = palette.bg;
  ctx.fillRect(pad, y - 34, stampW, 54);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, y - 34, stampW, 54);

  ctx.fillStyle = palette.ink;
  ctx.fillText(stampText, pad + 22, y + 3);

  // Category on right
  ctx.fillStyle = '#555D6B';
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  const catText = report.primaryCategoryLabel.toUpperCase();
  const catW = ctx.measureText(catText).width;
  if (pad + stampW + 28 < W - pad - catW) {
    ctx.textAlign = 'right';
    ctx.fillText(catText, W - pad, y + 1);
    ctx.textAlign = 'left';
  }

  // Verdict Title
  y += 82;
  ctx.fillStyle = '#14181F';
  ctx.font = '600 50px Georgia, serif';
  const titleLines = wrapCanvasText(ctx, report.verdictTitle, W - pad * 2, 2);
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += 58;
  }

  // Thin rule
  y += 6;
  ctx.strokeStyle = '#DDD8CE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();

  // PII-redacted excerpt card
  y += 34;
  ctx.fillStyle = '#5B6D80';
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('Message excerpt (personal details removed)', pad, y);

  y += 16;
  const excerptBoxH = 224;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(pad, y, W - pad * 2, excerptBoxH);
  ctx.strokeStyle = '#D6DEE6';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, y, W - pad * 2, excerptBoxH);

  // Left accent bar on excerpt
  ctx.fillStyle = palette.ink;
  ctx.fillRect(pad, y, 8, excerptBoxH);

  ctx.fillStyle = '#102030';
  ctx.font = '400 24px system-ui, -apple-system, sans-serif';
  const redactedSnippet = report.redaction.redactedText.replace(/\s+/g, ' ').trim();
  const excerptLines = wrapCanvasText(ctx, `"${redactedSnippet}"`, W - pad * 2 - 64, 5);
  let ey = y + 46;
  for (const line of excerptLines) {
    ctx.fillText(line, pad + 32, ey);
    ey += 35;
  }

  // Manipulation Tactics Bars
  y += excerptBoxH + 46;
  ctx.fillStyle = '#5B6D80';
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('Pressure tactics detected', pad, y);
  y += 24;

  const topTactics = report.tactics.slice(0, 4);
  const maxWeight = Math.max(1, ...topTactics.map((t) => t.totalWeight));

  if (topTactics.length === 0) {
    ctx.fillStyle = '#5B6D80';
    ctx.font = '400 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('No strong pressure patterns found.', pad, y + 22);
    y += 50;
  } else {
    const labelFont = '600 21px system-ui, -apple-system, sans-serif';
    ctx.font = labelFont;
    const maxLabelW = Math.max(
      260,
      ...topTactics.map((item) => {
        const meta = TACTIC_META[item.tactic];
        return ctx.measureText(`${meta.label} (${item.count})`).width;
      }),
    );
    const barX = pad + Math.min(410, Math.ceil(maxLabelW) + 28);
    const barW = W - pad - barX;

    for (const item of topTactics) {
      const meta = TACTIC_META[item.tactic];
      ctx.fillStyle = '#102030';
      ctx.font = labelFont;
      const lbl = `${meta.label} (${item.count})`;
      ctx.fillText(lbl, pad, y + 18, barX - pad - 18);

      ctx.fillStyle = '#D6DEE6';
      ctx.fillRect(barX, y + 2, barW, 20);

      const fillW = Math.max(24, Math.round((item.totalWeight / maxWeight) * barW));
      ctx.fillStyle = meta.color;
      ctx.fillRect(barX, y + 2, fillW, 20);

      y += 42;
    }
  }

  // Top 3 Avoid rules
  y += 26;
  ctx.fillStyle = '#9E1C28';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('What to avoid', pad, y);
  y += 20;

  const rules = report.playbook.neverDo.slice(0, 3);
  const fallbackRules = [
    'Never share OTPs, UPI PINs, or remote-access codes.',
    'Do not call back phone numbers embedded in the message.',
    'Verify claims via official websites or printed card numbers.',
  ];
  const displayRules = rules.length > 0 ? rules : fallbackRules;
  const maxFooterY = H - 146;

  for (let i = 0; i < displayRules.length; i += 1) {
    const rule = displayRules[i];
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    const rLines = wrapCanvasText(ctx, rule, W - pad * 2 - 96, 3);
    const boxH = rLines.length === 1 ? 66 : rLines.length === 2 ? 84 : 108;
    if (y + boxH > maxFooterY - 12) break;

    ctx.fillStyle = '#FDF3F3';
    ctx.fillRect(pad, y, W - pad * 2, boxH);
    ctx.fillStyle = '#9E1C28';
    ctx.fillRect(pad, y, 6, boxH);

    ctx.font = '600 20px ui-monospace, Menlo, monospace';
    ctx.fillText(`${i + 1}.`, pad + 22, y + Math.round(boxH / 2) + 7);

    ctx.fillStyle = '#102030';
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    const lineH = 27;
    const totalTextH = rLines.length * lineH;
    let ry = y + Math.round((boxH - totalTextH) / 2) + 20;
    for (const line of rLines) {
      ctx.fillText(line, pad + 64, ry);
      ry += lineH;
    }
    y += boxH + 14;
  }

  // Helpline footer strip
  const footerY = H - 134;
  ctx.strokeStyle = '#102030';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footerY);
  ctx.lineTo(W - pad, footerY);
  ctx.stroke();

  const firstChannel = report.playbook.officialChannels[0];
  ctx.fillStyle = '#102030';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Checked locally with ScamAutopsy', pad, footerY + 40);

  ctx.fillStyle = '#5B6D80';
  ctx.font = '400 17px ui-monospace, Menlo, monospace';
  ctx.fillText(
    firstChannel ? `Report: ${firstChannel.name} (${firstChannel.contact})` : 'Local browser check. Nothing uploaded.',
    pad,
    footerY + 72,
    W - pad * 2,
  );
}

export function WarningCardModal({ report, onClose }: WarningCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const shareCaption = useMemo(() => {
    const tactics = report.tactics
      .slice(0, 3)
      .map((t) => TACTIC_META[t.tactic].label)
      .join(', ');
    const helpline = report.playbook.officialChannels[0]
      ? `${report.playbook.officialChannels[0].name}: ${report.playbook.officialChannels[0].contact}`
      : 'your local cybercrime helpline';
    return [
      `SCAM ALERT (${report.riskLevel.toUpperCase()} ${report.riskScore}/100): ${report.verdictTitle}`,
      `Category: ${report.primaryCategoryLabel}`,
      tactics ? `Tactics detected: ${tactics}` : '',
      `Safety rule: ${report.playbook.neverDo[0] ?? 'Never share OTPs, PINs, or click urgent unverified links.'}`,
      `Official reporting: ${helpline}`,
      `— Analyzed privately (PII redacted) with ScamAutopsy`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [report]);

  useEffect(() => {
    let active = true;
    const draw = () => {
      if (active && canvasRef.current) {
        drawWarningPoster(canvasRef.current, report);
      }
    };
    draw();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw).catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [report]);

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `scamautopsy-warning-${report.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  async function handleCopyCaption() {
    try {
      await navigator.clipboard.writeText(shareCaption);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      setCopiedCaption(false);
    }
  }

  return (
    <div
      className="overlay-backdrop is-centered"
      id="warning-card-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="warning-card-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel is-wide" id="warning-card-modal">
        <div className="sheet-header">
          <div>
            <h2 className="sheet-title" id="warning-card-title">
              Warning image
            </h2>
            <p className="sheet-subtitle">
              1080 × 1350 PNG with personal details automatically hidden.
            </p>
          </div>
          <button
            id="warning-card-close-btn"
            type="button"
            className="link-btn"
            onClick={onClose}
            aria-label="Close warning image modal"
          >
            Close
          </button>
        </div>

        <div className="sheet-body">
          <div className="poster-modal-grid">
            <div>
              <canvas
                ref={canvasRef}
                id="warning-poster-canvas"
                className="poster-canvas"
                aria-label={`Community warning poster showing ${report.riskLevel} risk ${report.riskScore} out of 100`}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p className="field-help" style={{ margin: 0 }}>
                {report.redaction.items.length} personal identifier(s) removed before generating this
                image.
              </p>

              <div>
                <label className="field-label" htmlFor="warning-caption-textarea">
                  Caption to send with image
                </label>
                <textarea
                  id="warning-caption-textarea"
                  className="draft-textarea"
                  style={{ minHeight: 190 }}
                  value={shareCaption}
                  readOnly
                />
              </div>

              <button
                id="warning-download-png-btn"
                type="button"
                className="btn btn-primary btn-full"
                onClick={handleDownloadPng}
              >
                Download PNG
              </button>
              <button
                id="warning-copy-caption-btn"
                type="button"
                className="btn btn-full"
                onClick={handleCopyCaption}
              >
                {copiedCaption ? 'Caption copied' : 'Copy caption'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
