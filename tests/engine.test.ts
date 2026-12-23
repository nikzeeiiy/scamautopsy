import { describe, expect, it } from 'vitest';
import {
  CATEGORY_LABELS,
  DEFAULT_AI_CONFIG,
  SAMPLE_CASES,
  TACTIC_META,
  analyzeMessage,
  analyzeUrls,
  buildComplaintDraft,
  buildVerificationPlaybook,
  detectHomoglyphs,
  extractUrls,
  getJurisdictionOptions,
  levenshteinDistance,
  redactPii,
  runAiEnrichment,
  shannonEntropy,
} from '../src/engine/index.ts';
import type {
  EvidenceSpan,
  ForensicReport,
  Jurisdiction,
  ManipulationTactic,
  ScamCategory,
} from '../src/engine/types.ts';

function assertSpanIntegrity(spans: EvidenceSpan[], inputText: string): void {
  for (let i = 0; i < spans.length; i += 1) {
    const span = spans[i];
    expect(span.start).toBeGreaterThanOrEqual(0);
    expect(span.end).toBeGreaterThan(span.start);
    expect(span.end).toBeLessThanOrEqual(inputText.length);
    expect(span.text).toBe(inputText.slice(span.start, span.end));
    expect([1, 2, 3]).toContain(span.severity);
    expect(span.weight).toBeGreaterThan(0);

    if (i > 0) {
      const prev = spans[i - 1];
      // Sorted ascending and strictly non-overlapping
      expect(span.start).toBeGreaterThanOrEqual(prev.end);
    }
  }
}

function assertReportContract(report: ForensicReport, inputText: string): void {
  expect(report.inputText).toBe(inputText);
  expect(report.riskScore).toBeGreaterThanOrEqual(0);
  expect(report.riskScore).toBeLessThanOrEqual(100);
  expect(['low', 'guarded', 'elevated', 'high', 'critical']).toContain(report.riskLevel);
  expect(report.meta.localOnly).toBe(true);
  expect(report.meta.charCount).toBe(inputText.length);
  expect(report.meta.processingMs).toBeGreaterThanOrEqual(0);
  expect(report.verdictTitle.length).toBeGreaterThan(0);
  expect(report.verdictSummary.length).toBeGreaterThan(0);
  expect(report.primaryCategoryLabel.length).toBeGreaterThan(0);
  assertSpanIntegrity(report.spans, inputText);
}

describe('Engine metadata & defaults', () => {
  it('defines metadata for all 8 manipulation tactics', () => {
    const tactics: ManipulationTactic[] = [
      'urgency',
      'authority',
      'fear',
      'secrecy',
      'greed',
      'advance_fee',
      'emotional',
      'technical_trap',
    ];
    for (const tactic of tactics) {
      expect(TACTIC_META[tactic]).toBeDefined();
      expect(TACTIC_META[tactic].id).toBe(tactic);
      expect(TACTIC_META[tactic].label.length).toBeGreaterThan(0);
      expect(TACTIC_META[tactic].description.length).toBeGreaterThan(0);
    }
  });

  it('defines labels for all scam categories and safe default AI config', () => {
    expect(Object.keys(CATEGORY_LABELS).length).toBeGreaterThanOrEqual(10);
    expect(CATEGORY_LABELS.likely_benign).toBeTruthy();
    expect(DEFAULT_AI_CONFIG.provider).toBe('none');
    expect(DEFAULT_AI_CONFIG.apiKey).toBe('');
  });

  it('lists all supported jurisdictions', () => {
    const options = getJurisdictionOptions();
    const values = options.map((opt) => (typeof opt === 'string' ? opt : opt.value ?? opt.id));
    for (const code of ['IN', 'US', 'UK', 'EU', 'GLOBAL'] as const) {
      expect(values).toContain(code);
    }
  });
});

describe('Mathematical URL forensic primitives', () => {
  describe('shannonEntropy', () => {
    it('returns 0 for empty and single-character strings', () => {
      expect(shannonEntropy('')).toBe(0);
      expect(shannonEntropy('a')).toBe(0);
      expect(shannonEntropy('aaaaaaaaaa')).toBe(0);
    });

    it('scores repetitive strings lower than random/diverse strings', () => {
      const repetitive = shannonEntropy('aaaabbbb');
      const englishWord = shannonEntropy('onlinesbi');
      const randomToken = shannonEntropy('x9k2m7q4p8z1v6r3');
      expect(repetitive).toBeLessThan(englishWord);
      expect(englishWord).toBeLessThan(randomToken);
      expect(randomToken).toBeGreaterThan(3.5);
    });
  });

  describe('levenshteinDistance', () => {
    it('computes exact match, substitution, insertion, and deletion accurately', () => {
      expect(levenshteinDistance('paypal', 'paypal')).toBe(0);
      expect(levenshteinDistance('paypal', 'paypa1')).toBe(1);
      expect(levenshteinDistance('amazon', 'amazn')).toBe(1);
      expect(levenshteinDistance('sbi', 'sbii')).toBe(1);
      expect(levenshteinDistance('', 'abc')).toBe(3);
      expect(levenshteinDistance('abc', '')).toBe(3);
      expect(levenshteinDistance('', '')).toBe(0);
    });

    it('is symmetric for arbitrary pairs', () => {
      const pairs: Array<[string, string]> = [
        ['onlinesbi', 'on1inesbi'],
        ['hdfcbank', 'hdfc-bnk'],
        ['microsoft', 'rnicrosoft'],
        ['kitten', 'sitting'],
      ];
      for (const [a, b] of pairs) {
        expect(levenshteinDistance(a, b)).toBe(levenshteinDistance(b, a));
      }
    });
  });

  describe('detectHomoglyphs', () => {
    it('detects Cyrillic lookalike characters in spoofed bank URLs', () => {
      // Cyrillic а (U+0430), е (U+0435), о (U+043E)
      const spoofed = 'https://\u0430m\u0430z\u043en-s\u0435curity.com';
      const findings = detectHomoglyphs(spoofed);
      expect(findings.length).toBeGreaterThanOrEqual(3);
      const looksLikeSet = new Set(findings.map((f) => f.looksLike));
      expect(looksLikeSet.has('a')).toBe(true);
      expect(looksLikeSet.has('e')).toBe(true);
      expect(looksLikeSet.has('o')).toBe(true);
      for (const finding of findings) {
        expect(finding.script.toLowerCase()).toContain('cyrillic');
        expect(finding.codePoint).toMatch(/^U\+/i);
      }
    });

    it('returns an empty list for clean ASCII domains', () => {
      expect(detectHomoglyphs('https://www.onlinesbi.sbi/login')).toEqual([]);
      expect(detectHomoglyphs('https://github.com/openai')).toEqual([]);
    });
  });

  describe('extractUrls', () => {
    it('extracts http, https, www, and bare domains while stripping trailing punctuation', () => {
      const text =
        'Check https://example.com/login, http://192.168.1.10/pay! Also www.paypal.com/verify. Or visit sb1-kyc-verify.xyz; thanks (see github.com/org/repo).';
      const urls = extractUrls(text);
      expect(urls.some((u) => u === 'https://example.com/login')).toBe(true);
      expect(urls.some((u) => u === 'http://192.168.1.10/pay')).toBe(true);
      expect(urls.some((u) => u.includes('www.paypal.com/verify'))).toBe(true);
      expect(urls.some((u) => u.includes('sb1-kyc-verify.xyz'))).toBe(true);
      expect(urls.some((u) => u.includes('github.com/org/repo'))).toBe(true);
      for (const u of urls) {
        expect(u).not.toMatch(/[.,!;)]$/);
      }
    });

    it('returns an empty list when no URLs exist', () => {
      expect(extractUrls('Meeting moved to 4 PM in Conference Room B.')).toEqual([]);
    });
  });

  describe('analyzeUrls', () => {
    it('flags homoglyph bank spoof as high risk', () => {
      // Cyrillic о (U+043E), а (U+0430)
      const text = 'Update KYC immediately at https://\u043enlinesbi.sbi.verify-now.xyz/login';
      const findings = analyzeUrls(text);
      expect(findings.length).toBeGreaterThanOrEqual(1);
      const target = findings[0];
      expect(target.homoglyphs.length).toBeGreaterThanOrEqual(1);
      expect(target.riskScore).toBeGreaterThanOrEqual(50);
    });

    it('flags typosquatted brands (paypa1.com, sb1-kyc-verify.xyz)', () => {
      const findings = analyzeUrls('Verify https://paypa1.com/account and https://sb1-kyc-verify.xyz/pan');
      expect(findings.length).toBeGreaterThanOrEqual(2);
      const paypal = findings.find((f) => f.host.includes('paypa1.com'));
      const sbi = findings.find((f) => f.host.includes('sb1-kyc-verify.xyz'));
      expect(paypal).toBeDefined();
      expect(paypal!.riskScore).toBeGreaterThanOrEqual(35);
      expect(sbi).toBeDefined();
      expect(sbi!.riskScore).toBeGreaterThanOrEqual(35);
    });

    it('flags subdomain spoofing (sbi.co.in.secure-update.top)', () => {
      const findings = analyzeUrls('Open https://sbi.co.in.secure-update.top/kyc');
      expect(findings.length).toBe(1);
      expect(findings[0].riskScore).toBeGreaterThanOrEqual(45);
      expect(
        findings[0].impersonatedBrand?.reason === 'subdomain_spoof' ||
          findings[0].flags.some((fl) => /subdomain/i.test(`${fl.code} ${fl.label} ${fl.detail}`)),
      ).toBe(true);
    });

    it('flags raw IP URLs and URL shorteners', () => {
      const findings = analyzeUrls('Download from http://185.220.101.4/update.apk or https://bit.ly/3xFake1');
      expect(findings.length).toBe(2);
      const ipFinding = findings.find((f) => f.host.includes('185.220.101.4'));
      const shortener = findings.find((f) => f.host.includes('bit.ly'));
      expect(ipFinding).toBeDefined();
      expect(ipFinding!.riskScore).toBeGreaterThanOrEqual(30);
      expect(ipFinding!.flags.some((fl) => /ip/i.test(`${fl.code} ${fl.label} ${fl.detail}`))).toBe(true);
      expect(shortener).toBeDefined();
      expect(shortener!.riskScore).toBeGreaterThanOrEqual(15);
      expect(shortener!.flags.some((fl) => /short/i.test(`${fl.code} ${fl.label} ${fl.detail}`))).toBe(true);
    });

    it('keeps legitimate official domains low risk', () => {
      const findings = analyzeUrls('Official portals: https://www.onlinesbi.sbi and https://github.com');
      expect(findings.length).toBe(2);
      for (const finding of findings) {
        expect(finding.riskScore).toBeLessThan(30);
        expect(finding.riskLevel).toBe('low');
      }
    });
  });
});

describe('PII redaction engine', () => {
  it('redacts phones, emails, UPI IDs, cards, Aadhaar-like IDs, SSN, explicit OTPs, and URLs', () => {
    const secrets = {
      inPhone: '+91 9876543210',
      inPhonePlain: '9123456789',
      usPhone: '(415) 555-0199',
      email: 'victim.name@example.org',
      upi1: 'rahul@okaxis',
      upi2: 'shop@ybl',
      card: '4532 1488 0343 6467',
      aadhaar: '2345 6789 0123',
      ssn: '123-45-6789',
      otp: '482910',
      url: 'https://sb1-kyc-verify.xyz/claim',
    };

    const input = [
      `Call ${secrets.inPhone} or ${secrets.inPhonePlain} or US line ${secrets.usPhone}.`,
      `Email ${secrets.email} with receipt.`,
      `Pay via UPI ${secrets.upi1} or ${secrets.upi2}.`,
      `Card ${secrets.card}, Aadhaar ${secrets.aadhaar}, SSN ${secrets.ssn}.`,
      `Do not share OTP: ${secrets.otp}.`,
      `Link: ${secrets.url}`,
    ].join(' ');

    const result = redactPii(input);

    for (const [label, secret] of Object.entries(secrets)) {
      expect(result.redactedText, `Expected ${label} (${secret}) to be redacted`).not.toContain(secret);
    }

    expect(result.items.length).toBeGreaterThanOrEqual(8);
    expect(result.counts.phone ?? 0).toBeGreaterThanOrEqual(2);
    expect(result.counts.email ?? 0).toBeGreaterThanOrEqual(1);
    expect(result.counts.upi ?? 0).toBeGreaterThanOrEqual(2);
    expect(result.counts.card ?? 0).toBeGreaterThanOrEqual(1);
    expect(result.counts.gov_id ?? 0).toBeGreaterThanOrEqual(1);
    expect(result.counts.otp ?? 0).toBeGreaterThanOrEqual(1);
    expect(result.counts.url ?? 0).toBeGreaterThanOrEqual(1);

    for (const item of result.items) {
      expect(item.start).toBeGreaterThanOrEqual(0);
      expect(item.end).toBeGreaterThan(item.start);
      expect(item.end).toBeLessThanOrEqual(input.length);
      expect(input.slice(item.start, item.end)).toBe(item.original);
      expect(item.masked).not.toBe(item.original);
    }
  });
});

describe('analyzeMessage on built-in SAMPLE_CASES', () => {
  it('contains both scam cases and benign control cases', () => {
    expect(SAMPLE_CASES.length).toBeGreaterThanOrEqual(6);
    expect(SAMPLE_CASES.some((s) => s.isScam)).toBe(true);
    expect(SAMPLE_CASES.some((s) => !s.isScam)).toBe(true);
  });

  for (const sample of SAMPLE_CASES) {
    it(`classifies sample "${sample.id}" (${sample.isScam ? 'scam' : 'benign'}) accurately with intact spans`, () => {
      const report = analyzeMessage(sample.message, {
        jurisdiction: sample.jurisdiction,
        sender: sample.sender,
        channel: sample.channel,
      });

      assertReportContract(report, sample.message);

      if (sample.isScam) {
        expect(report.riskScore).toBeGreaterThanOrEqual(55);
        expect(['elevated', 'high', 'critical']).toContain(report.riskLevel);
        expect(report.primaryCategory).not.toBe('likely_benign');
        // Verify expected category matches primary or top candidate categories
        const topCategories = report.categories.slice(0, 3).map((c) => c.category);
        expect(
          report.primaryCategory === sample.expectedCategory || topCategories.includes(sample.expectedCategory),
        ).toBe(true);
      } else {
        expect(report.riskScore).toBeLessThan(35);
        expect(['low', 'guarded']).toContain(report.riskLevel);
        expect(report.primaryCategory).toBe('likely_benign');
      }
    });
  }
});

describe('Major scam archetype detection', () => {
  const archetypeCases: Array<{
    name: string;
    message: string;
    expectedCategory: ScamCategory;
    minScore?: number;
  }> = [
    {
      name: 'digital arrest',
      message:
        'URGENT: This is Inspector Verma from CBI & Narcotics Bureau. An arrest warrant is issued under your Aadhaar for money laundering. Do not disconnect the Skype video call and do not tell family members. Transfer Rs 85000 to RBI verification escrow account immediately to avoid digital arrest.',
      expectedCategory: 'digital_arrest',
      minScore: 65,
    },
    {
      name: 'UPI QR receive trap',
      message:
        'I have purchased your sofa on OLX for Rs 15000. Scan this QR code and enter your UPI PIN to receive money into your account right now. Fast approval expires in 10 minutes.',
      expectedCategory: 'upi_qr_trap',
      minScore: 55,
    },
    {
      name: 'bank KYC phishing',
      message:
        'Dear customer, your SBI bank account will be blocked today because PAN KYC has expired. Update immediately at https://sb1-kyc-verify.xyz/pan or lose access within 2 hours.',
      expectedCategory: 'bank_kyc_phishing',
      minScore: 55,
    },
    {
      name: 'fake job / internship fee',
      message:
        'Congratulations! You are selected for a remote data entry job paying Rs 65000/month with guaranteed daily returns. Pay a refundable registration fee and training deposit of Rs 2499 via UPI to hrdesk@ybl to unlock your offer letter.',
      expectedCategory: 'job_internship_scam',
      minScore: 50,
    },
    {
      name: 'courier customs',
      message:
        'FedEx Customs Alert: Your parcel containing illegal passports and narcotics has been seized at Mumbai airport. Pay customs clearance fee immediately or police action will be filed within 1 hour.',
      expectedCategory: 'courier_customs',
      minScore: 55,
    },
    {
      name: 'electricity / utility disconnect',
      message:
        'FINAL NOTICE: Your electricity power will be disconnected tonight at 9:30 PM because last month bill was not updated. Immediately call our officer at +91 9876543210 to avoid power cut.',
      expectedCategory: 'utility_disconnect',
      minScore: 55,
    },
    {
      name: 'remote-access AnyDesk / APK takeover',
      message:
        'To reverse your failed refund, download AnyDesk and install support-refund.apk from http://185.220.101.9/support.apk. Share the 9-digit screen code and OTP with our technician immediately.',
      expectedCategory: 'remote_access_takeover',
      minScore: 60,
    },
    {
      name: 'investment / crypto guaranteed return',
      message:
        'Exclusive VIP Telegram group! Double your money in 7 days with 300% guaranteed crypto returns and zero risk. Send USDT deposit today before slots close forever.',
      expectedCategory: 'investment_crypto',
      minScore: 55,
    },
    {
      name: 'rental advance scam',
      message:
        'I am an army officer posted abroad renting my 2BHK fully furnished flat cheap. Many buyers are waiting—pay a refundable token advance of Rs 15000 via UPI before I ship the keys for inspection.',
      expectedCategory: 'rental_advance',
      minScore: 50,
    },
    {
      name: 'AI voice-clone / emergency impersonation',
      message:
        'Mom, this is me on a new phone—I lost mine after a car accident and I am stuck at the hospital/police station. Please do not call my old number and keep this secret from Dad. Wire $2,500 right now via Zelle or gift card.',
      expectedCategory: 'impersonation_emergency',
      minScore: 55,
    },
  ];

  for (const tc of archetypeCases) {
    it(`detects ${tc.name}`, () => {
      const report = analyzeMessage(tc.message);
      assertReportContract(report, tc.message);
      expect(report.riskScore).toBeGreaterThanOrEqual(tc.minScore ?? 50);
      const topCategories = report.categories.slice(0, 3).map((c) => c.category);
      expect(report.primaryCategory === tc.expectedCategory || topCategories.includes(tc.expectedCategory)).toBe(true);
    });
  }

  it('keeps benign everyday messages low risk without false positives', () => {
    const benignMessages = [
      'Hey, are we still meeting for coffee at 5 PM near the library? Let me know if you want me to grab a table.',
      'Your dentist appointment is confirmed for Tuesday at 10:30 AM. Reply YES to confirm or call our clinic front desk to reschedule.',
      'Team reminder: Sprint retro starts in 30 minutes in Room 4B. Please add your notes to the shared doc before we begin.',
    ];
    for (const msg of benignMessages) {
      const report = analyzeMessage(msg);
      assertReportContract(report, msg);
      expect(report.riskScore).toBeLessThan(35);
      expect(report.primaryCategory).toBe('likely_benign');
    }
  });
});

describe('Complaint drafts & verification playbooks', () => {
  const samplePiiMessage =
    'URGENT CBI digital arrest warrant! Call +91 9876543210, email agent@fake-cbi.xyz, transfer to scammer@okaxis. Share OTP: 739104. Link: https://sb1-kyc-verify.xyz/pay';

  it('generates jurisdiction-specific drafts across IN, US, UK, EU, and GLOBAL', () => {
    const expectations: Array<{
      jurisdiction: Jurisdiction;
      mustMatch: RegExp;
    }> = [
      { jurisdiction: 'IN', mustMatch: /1930/ },
      { jurisdiction: 'US', mustMatch: /FTC/i },
      { jurisdiction: 'UK', mustMatch: /Action Fraud/i },
      { jurisdiction: 'EU', mustMatch: /Europol|ECC|cert|national|112|cyber/i },
      { jurisdiction: 'GLOBAL', mustMatch: /bank|local|cyber|police|interpol|report/i },
    ];

    for (const { jurisdiction, mustMatch } of expectations) {
      const report = analyzeMessage(samplePiiMessage, { jurisdiction });
      const draft = buildComplaintDraft(report, true);
      const combined = `${draft.portalName} ${draft.portalUrl} ${draft.helpline} ${draft.formalReport}`;

      expect(draft.jurisdiction).toBe(jurisdiction);
      expect(draft.portalName.length).toBeGreaterThan(0);
      expect(draft.portalUrl.length).toBeGreaterThan(0);
      expect(draft.helpline.length).toBeGreaterThan(0);
      expect(draft.subject.length).toBeGreaterThan(0);
      expect(draft.bankFreezeNote.length).toBeGreaterThan(0);
      expect(draft.familyAlertMessage.length).toBeGreaterThan(0);
      expect(combined).toMatch(mustMatch);

      // Redacted draft must not leak raw PII secrets
      expect(draft.formalReport).not.toContain('9876543210');
      expect(draft.formalReport).not.toContain('agent@fake-cbi.xyz');
      expect(draft.formalReport).not.toContain('scammer@okaxis');
      expect(draft.formalReport).not.toContain('739104');
    }
  });

  it('builds actionable verification playbooks', () => {
    const report = analyzeMessage(samplePiiMessage, { jurisdiction: 'IN' });
    const playbook = buildVerificationPlaybook(report.primaryCategory, 'IN');
    expect(playbook.headline.length).toBeGreaterThan(0);
    expect(playbook.immediateActions.length).toBeGreaterThan(0);
    expect(playbook.counterQuestions.length).toBeGreaterThan(0);
    expect(playbook.neverDo.length).toBeGreaterThan(0);
    expect(playbook.officialChannels.length).toBeGreaterThan(0);
  });
});

describe('Optional AI enrichment', () => {
  it('refuses to send any request when provider is "none"', async () => {
    const report = analyzeMessage('Hello, see you at dinner tonight.');
    await expect(runAiEnrichment(report, DEFAULT_AI_CONFIG)).rejects.toThrow(
      /Select an AI provider/i,
    );
  });

  it('rejects non-http(s) Ollama URLs and embedded credentials', async () => {
    const report = analyzeMessage('Hello, see you at dinner tonight.');
    await expect(
      runAiEnrichment(report, {
        ...DEFAULT_AI_CONFIG,
        provider: 'ollama',
        ollamaUrl: 'javascript:alert(1)',
      }),
    ).rejects.toThrow(/http:\/\/ or https:\/\//i);

    await expect(
      runAiEnrichment(report, {
        ...DEFAULT_AI_CONFIG,
        provider: 'ollama',
        ollamaUrl: 'http://user:pass@localhost:11434',
      }),
    ).rejects.toThrow(/credentials/i);
  });
});

describe('Edge cases & robustness', () => {
  it('handles empty and whitespace-only strings safely', () => {
    for (const input of ['', '   ', '\n\t\r\n']) {
      const report = analyzeMessage(input);
      assertReportContract(report, input);
      expect(report.riskScore).toBe(0);
      expect(report.spans).toEqual([]);
      expect(report.urls).toEqual([]);
      expect(report.primaryCategory).toBe('likely_benign');
    }
  });

  it('processes very long inputs quickly (< 500ms) with valid spans', () => {
    const chunk =
      'URGENT: Your bank account will be blocked in 2 hours. Verify KYC at https://sb1-kyc-verify.xyz or call +91 9876543210. ';
    const longInput = chunk.repeat(400); // ~48k chars
    const start = performance.now();
    const report = analyzeMessage(longInput);
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(500);
    assertReportContract(report, longInput);
    expect(report.riskScore).toBeGreaterThanOrEqual(55);
  });

  it('treats HTML/XSS payloads as inert text without mutating content', () => {
    const xssPayload =
      '<script>alert(1)</script><img src=x onerror=alert("xss")> URGENT account blocked verify now!';
    const report = analyzeMessage(xssPayload);
    assertReportContract(report, xssPayload);
    expect(report.inputText).toBe(xssPayload);
    expect(report.meta.localOnly).toBe(true);
  });

  it('handles Unicode, multilingual text, and emojis without breaking span slicing', () => {
    const unicodeInput =
      '🚨🔥 URGENT! आपात्कालीन अलर्ट — Verify KYC now at https://sb1-kyc-verify.xyz 💰🔐 Don’t tell anyone 🤫';
    const report = analyzeMessage(unicodeInput);
    assertReportContract(report, unicodeInput);
    expect(report.riskScore).toBeGreaterThanOrEqual(45);
    expect(report.urls.length).toBeGreaterThanOrEqual(1);
  });
});
