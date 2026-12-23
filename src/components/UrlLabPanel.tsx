import type { UrlFinding } from '../engine/types.ts';

interface UrlLabPanelProps {
  urls: UrlFinding[];
}

export function UrlLabPanel({ urls }: UrlLabPanelProps) {
  if (urls.length === 0) {
    return <p className="section-note">No links were found in this message.</p>;
  }

  return (
    <div id="url-lab-panel">
      {urls.map((url, idx) => {
        const riskClass = `risk-${url.riskLevel}`;
        return (
          <div className="url-item" key={`${url.raw}-${idx}`} id={`url-card-${idx}`}>
            <div className="url-top">
              <span className="url-host">{url.host || url.raw}</span>
              <span className={`url-score ${riskClass}`}>
                {url.riskScore}/100 · {url.riskLevel}
              </span>
            </div>

            {url.impersonatedBrand && (
              <div className="url-diff">
                Pretends to be <strong>{url.impersonatedBrand.brand}</strong> (
                <code>{url.impersonatedBrand.officialDomain}</code>), actually goes to{' '}
                <code>{url.host}</code>.
              </div>
            )}

            {url.homoglyphs.length > 0 && (
              <div className="homoglyph-line">
                Lookalike characters:{' '}
                {url.homoglyphs
                  .map((h) => `"${h.char}" (${h.script} ${h.codePoint} → "${h.looksLike}")`)
                  .join(', ')}
              </div>
            )}

            {url.flags.length > 0 && (
              <ul className="url-flags">
                {url.flags.map((flag, fi) => (
                  <li key={`${flag.code}-${fi}`}>
                    <strong>{flag.label}:</strong> {flag.detail}
                  </li>
                ))}
              </ul>
            )}

            <div className="section-note mono" style={{ marginTop: 6, fontSize: 12 }}>
              entropy {url.entropy.toFixed(2)} bits/char · {url.protocol || 'no protocol'}
            </div>
          </div>
        );
      })}
    </div>
  );
}
