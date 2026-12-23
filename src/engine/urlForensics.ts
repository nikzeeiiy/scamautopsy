import type { RiskLevel, UrlFinding } from './types.ts';

interface BrandEntry {
  brand: string;
  officialDomain: string;
  officialDomains: string[];
  tokens: string[];
}

const BRAND_REGISTRY: BrandEntry[] = [
  { brand: 'SBI', officialDomain: 'sbi.co.in', officialDomains: ['sbi.co.in', 'onlinesbi.sbi', 'onlinesbi.com', 'sbi.bank.in', 'sbicard.com'], tokens: ['sbi', 'onlinesbi', 'sbicard', 'yonosbi'] },
  { brand: 'HDFC Bank', officialDomain: 'hdfcbank.com', officialDomains: ['hdfcbank.com', 'hdfc.com', 'hdfcbank.net'], tokens: ['hdfc', 'hdfcbank', 'netbanking'] },
  { brand: 'ICICI Bank', officialDomain: 'icicibank.com', officialDomains: ['icicibank.com', 'icicidirect.com'], tokens: ['icici', 'icicibank', 'imobile'] },
  { brand: 'Axis Bank', officialDomain: 'axisbank.com', officialDomains: ['axisbank.com', 'axis.bank.in'], tokens: ['axisbank', 'axis'] },
  { brand: 'Kotak Mahindra Bank', officialDomain: 'kotak.com', officialDomains: ['kotak.com', 'kotak.bank.in'], tokens: ['kotak', 'kotakbank', 'kotak811'] },
  { brand: 'Paytm', officialDomain: 'paytm.com', officialDomains: ['paytm.com', 'paytmbank.com'], tokens: ['paytm'] },
  { brand: 'PhonePe', officialDomain: 'phonepe.com', officialDomains: ['phonepe.com'], tokens: ['phonepe'] },
  { brand: 'Google Pay', officialDomain: 'pay.google.com', officialDomains: ['google.com', 'pay.google.com', 'g.co'], tokens: ['googlepay', 'gpay'] },
  { brand: 'India Post', officialDomain: 'indiapost.gov.in', officialDomains: ['indiapost.gov.in'], tokens: ['indiapost', 'indpost'] },
  { brand: 'FedEx', officialDomain: 'fedex.com', officialDomains: ['fedex.com'], tokens: ['fedex'] },
  { brand: 'DHL', officialDomain: 'dhl.com', officialDomains: ['dhl.com', 'dhl.de', 'dhl.in'], tokens: ['dhl'] },
  { brand: 'BlueDart', officialDomain: 'bluedart.com', officialDomains: ['bluedart.com'], tokens: ['bluedart'] },
  { brand: 'Amazon', officialDomain: 'amazon.com', officialDomains: ['amazon.com', 'amazon.in', 'amazon.co.uk', 'amazon.de', 'amzn.to', 'amzn.in'], tokens: ['amazon', 'amzn'] },
  { brand: 'Flipkart', officialDomain: 'flipkart.com', officialDomains: ['flipkart.com', 'fkrt.it'], tokens: ['flipkart'] },
  { brand: 'PayPal', officialDomain: 'paypal.com', officialDomains: ['paypal.com', 'paypal.me'], tokens: ['paypal'] },
  { brand: 'Apple', officialDomain: 'apple.com', officialDomains: ['apple.com', 'icloud.com'], tokens: ['apple', 'icloud'] },
  { brand: 'Microsoft', officialDomain: 'microsoft.com', officialDomains: ['microsoft.com', 'live.com', 'outlook.com', 'office.com', 'aka.ms'], tokens: ['microsoft', 'office365', 'outlook', 'onedrive'] },
  { brand: 'Google', officialDomain: 'google.com', officialDomains: ['google.com', 'google.co.in', 'google.co.uk', 'gmail.com', 'goo.gl', 'accounts.google.com'], tokens: ['google', 'gmail'] },
  { brand: 'Netflix', officialDomain: 'netflix.com', officialDomains: ['netflix.com'], tokens: ['netflix'] },
  { brand: 'UIDAI (Aadhaar)', officialDomain: 'uidai.gov.in', officialDomains: ['uidai.gov.in', 'myaadhaar.uidai.gov.in'], tokens: ['uidai', 'aadhaar', 'aadhar', 'myaadhaar'] },
  { brand: 'Income Tax India', officialDomain: 'incometax.gov.in', officialDomains: ['incometax.gov.in', 'incometaxindia.gov.in'], tokens: ['incometax', 'efiling', 'itrefund'] },
  { brand: 'BESCOM', officialDomain: 'bescom.karnataka.gov.in', officialDomains: ['bescom.karnataka.gov.in', 'bescom.org'], tokens: ['bescom'] },
  { brand: 'MSEDCL', officialDomain: 'mahadiscom.in', officialDomains: ['mahadiscom.in'], tokens: ['msedcl', 'mahadiscom'] },
  { brand: 'IRS', officialDomain: 'irs.gov', officialDomains: ['irs.gov'], tokens: ['irs'] },
  { brand: 'HMRC', officialDomain: 'gov.uk', officialDomains: ['gov.uk'], tokens: ['hmrc'] },
  { brand: 'WhatsApp', officialDomain: 'whatsapp.com', officialDomains: ['whatsapp.com', 'wa.me'], tokens: ['whatsapp'] },
  { brand: 'Telegram', officialDomain: 'telegram.org', officialDomains: ['telegram.org', 't.me'], tokens: ['telegram'] },
  { brand: 'Binance', officialDomain: 'binance.com', officialDomains: ['binance.com', 'binance.us'], tokens: ['binance'] },
  { brand: 'Coinbase', officialDomain: 'coinbase.com', officialDomains: ['coinbase.com'], tokens: ['coinbase'] },
  { brand: 'LinkedIn', officialDomain: 'linkedin.com', officialDomains: ['linkedin.com', 'lnkd.in'], tokens: ['linkedin'] },
  { brand: 'Indeed', officialDomain: 'indeed.com', officialDomains: ['indeed.com', 'indeed.co.in'], tokens: ['indeed'] },
];

const SHORTENER_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 't.ly', 'rb.gy', 'is.gd', 'shorturl.at',
  'cutt.ly', 'goo.gl', 'ow.ly', 'tiny.cc', 'rebrand.ly', 'short.io', 'v.gd',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'click', 'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'mov',
  'shop', 'buzz', 'info', 'support', 'icu', 'vip', 'rest', 'work',
  'cam', 'online', 'site', 'club', 'live', 'link', 'loan', 'sbs', 'cfd',
]);

const KNOWN_COMMON_TLDS = new Set([
  'com', 'org', 'net', 'gov', 'edu', 'in', 'co', 'uk', 'us', 'de', 'fr', 'au',
  'ca', 'io', 'me', 'app', 'dev', 'ai', 'ly', 'gl', 'gy', 'gd', 'at', 'to', 'be',
  'tv', 'cc', 'biz', 'sbi', 'bank',
  ...SUSPICIOUS_TLDS,
]);

const LURE_KEYWORDS = [
  'kyc', 'verify', 'verification', 'refund', 'urgent', 'login', 'signin',
  'update', 'support', 'secure', 'unlock', 'suspend', 'suspended', 'claim',
  'reward', 'bonus', 'customs', 'parcel', 'redelivery', 'disconnect',
  'power', 'bill', 'helpdesk', 'recover', 'auth', 'pan', 'otp', 'alert',
  'confirm', 'account', 'billing', 'payment', 'cashback', 'prize', 'wallet',
  'blocked', 'reactivate', 'clearance',
];

const CONFUSABLE_MAP: Record<string, { looksLike: string; script: string }> = {
  // Cyrillic lowercase
  '\u0430': { looksLike: 'a', script: 'Cyrillic' },
  '\u0435': { looksLike: 'e', script: 'Cyrillic' },
  '\u043E': { looksLike: 'o', script: 'Cyrillic' },
  '\u0440': { looksLike: 'p', script: 'Cyrillic' },
  '\u0441': { looksLike: 'c', script: 'Cyrillic' },
  '\u0443': { looksLike: 'y', script: 'Cyrillic' },
  '\u0445': { looksLike: 'x', script: 'Cyrillic' },
  '\u0456': { looksLike: 'i', script: 'Cyrillic' },
  '\u0457': { looksLike: 'i', script: 'Cyrillic' },
  '\u0458': { looksLike: 'j', script: 'Cyrillic' },
  '\u0455': { looksLike: 's', script: 'Cyrillic' },
  '\u04BB': { looksLike: 'h', script: 'Cyrillic' },
  '\u04CF': { looksLike: 'l', script: 'Cyrillic' },
  '\u0501': { looksLike: 'd', script: 'Cyrillic' },
  '\u051B': { looksLike: 'q', script: 'Cyrillic' },
  '\u051D': { looksLike: 'w', script: 'Cyrillic' },
  '\u043A': { looksLike: 'k', script: 'Cyrillic' },
  '\u043C': { looksLike: 'm', script: 'Cyrillic' },
  '\u043D': { looksLike: 'h', script: 'Cyrillic' },
  '\u0442': { looksLike: 't', script: 'Cyrillic' },
  '\u0432': { looksLike: 'b', script: 'Cyrillic' },
  '\u044C': { looksLike: 'b', script: 'Cyrillic' },
  '\u0433': { looksLike: 'r', script: 'Cyrillic' },
  '\u0437': { looksLike: '3', script: 'Cyrillic' },
  '\u0475': { looksLike: 'v', script: 'Cyrillic' },
  '\u0461': { looksLike: 'w', script: 'Cyrillic' },
  // Cyrillic uppercase
  '\u0410': { looksLike: 'A', script: 'Cyrillic' },
  '\u0412': { looksLike: 'B', script: 'Cyrillic' },
  '\u0415': { looksLike: 'E', script: 'Cyrillic' },
  '\u041A': { looksLike: 'K', script: 'Cyrillic' },
  '\u041C': { looksLike: 'M', script: 'Cyrillic' },
  '\u041D': { looksLike: 'H', script: 'Cyrillic' },
  '\u041E': { looksLike: 'O', script: 'Cyrillic' },
  '\u0420': { looksLike: 'P', script: 'Cyrillic' },
  '\u0421': { looksLike: 'C', script: 'Cyrillic' },
  '\u0422': { looksLike: 'T', script: 'Cyrillic' },
  '\u0425': { looksLike: 'X', script: 'Cyrillic' },
  '\u0406': { looksLike: 'I', script: 'Cyrillic' },
  '\u0405': { looksLike: 'S', script: 'Cyrillic' },
  '\u0408': { looksLike: 'J', script: 'Cyrillic' },
  // Greek lowercase
  '\u03B1': { looksLike: 'a', script: 'Greek' },
  '\u03B2': { looksLike: 'b', script: 'Greek' },
  '\u03B5': { looksLike: 'e', script: 'Greek' },
  '\u03B7': { looksLike: 'n', script: 'Greek' },
  '\u03B9': { looksLike: 'i', script: 'Greek' },
  '\u03BA': { looksLike: 'k', script: 'Greek' },
  '\u03BC': { looksLike: 'u', script: 'Greek' },
  '\u03BD': { looksLike: 'v', script: 'Greek' },
  '\u03BF': { looksLike: 'o', script: 'Greek' },
  '\u03C1': { looksLike: 'p', script: 'Greek' },
  '\u03C4': { looksLike: 't', script: 'Greek' },
  '\u03C5': { looksLike: 'u', script: 'Greek' },
  '\u03C7': { looksLike: 'x', script: 'Greek' },
  '\u03C9': { looksLike: 'w', script: 'Greek' },
  '\u03F2': { looksLike: 'c', script: 'Greek' },
  // Greek uppercase
  '\u0391': { looksLike: 'A', script: 'Greek' },
  '\u0392': { looksLike: 'B', script: 'Greek' },
  '\u0395': { looksLike: 'E', script: 'Greek' },
  '\u0396': { looksLike: 'Z', script: 'Greek' },
  '\u0397': { looksLike: 'H', script: 'Greek' },
  '\u0399': { looksLike: 'I', script: 'Greek' },
  '\u039A': { looksLike: 'K', script: 'Greek' },
  '\u039C': { looksLike: 'M', script: 'Greek' },
  '\u039D': { looksLike: 'N', script: 'Greek' },
  '\u039F': { looksLike: 'O', script: 'Greek' },
  '\u03A1': { looksLike: 'P', script: 'Greek' },
  '\u03A4': { looksLike: 'T', script: 'Greek' },
  '\u03A5': { looksLike: 'Y', script: 'Greek' },
  '\u03A7': { looksLike: 'X', script: 'Greek' },
  '\u03F9': { looksLike: 'C', script: 'Greek' },
  // Latin Extended / symbols
  '\u0131': { looksLike: 'i', script: 'Latin Extended' },
  '\u017F': { looksLike: 's', script: 'Latin Extended' },
  '\u0251': { looksLike: 'a', script: 'Latin Extended' },
  '\u0261': { looksLike: 'g', script: 'Latin Extended' },
  '\u2113': { looksLike: 'l', script: 'Symbol' },
  '\u0578': { looksLike: 'n', script: 'Armenian' },
  '\u0570': { looksLike: 'h', script: 'Armenian' },
  '\u0585': { looksLike: 'o', script: 'Armenian' },
};

const MULTI_PART_TLDS = new Set([
  'co.in', 'gov.in', 'nic.in', 'org.in', 'net.in', 'ac.in', 'co.uk', 'gov.uk',
  'org.uk', 'ac.uk', 'com.au', 'co.jp', 'com.br', 'bank.in', 'karnataka.gov.in',
]);

function formatCodePoint(ch: string): string {
  const cp = ch.codePointAt(0) ?? 0;
  return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

function getFullwidthAscii(ch: string): string | null {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return null;
  if (cp >= 0xff01 && cp <= 0xff5e) {
    return String.fromCharCode(cp - 0xfee0);
  }
  return null;
}

export function detectHomoglyphs(host: string): UrlFinding['homoglyphs'] {
  const findings: UrlFinding['homoglyphs'] = [];
  const seen = new Set<string>();
  for (const ch of host) {
    if (seen.has(ch)) continue;
    const mapped = CONFUSABLE_MAP[ch];
    if (mapped) {
      seen.add(ch);
      findings.push({
        char: ch,
        looksLike: mapped.looksLike,
        codePoint: formatCodePoint(ch),
        script: mapped.script,
      });
      continue;
    }
    const fw = getFullwidthAscii(ch);
    if (fw !== null) {
      seen.add(ch);
      findings.push({
        char: ch,
        looksLike: fw,
        codePoint: formatCodePoint(ch),
        script: 'Fullwidth',
      });
    }
  }
  return findings;
}

function toUnicodeAscii(str: string): string {
  let out = '';
  for (const ch of str) {
    const mapped = CONFUSABLE_MAP[ch];
    if (mapped) {
      out += mapped.looksLike;
      continue;
    }
    const fw = getFullwidthAscii(ch);
    if (fw !== null) {
      out += fw;
      continue;
    }
    out += ch;
  }
  return out.toLowerCase();
}

function toSkeletonVariants(token: string): string[] {
  const base = toUnicodeAscii(token)
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/0/g, 'o')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b')
    .replace(/\$/g, 's');

  const variants = new Set<string>([base]);
  if (base.includes('1')) {
    variants.add(base.replace(/1/g, 'i'));
    variants.add(base.replace(/1/g, 'l'));
  }
  if (base.includes('!')) {
    variants.add(base.replace(/!/g, 'i'));
  }
  return Array.from(variants);
}

export function shannonEntropy(str: string): number {
  if (!str) return 0;
  const freq = new Map<string, number>();
  for (const ch of str) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  const len = str.length;
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(4));
}

export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;

  const [shortStr, longStr] = s.length <= t.length ? [s, t] : [t, s];
  const prev = new Array<number>(shortStr.length + 1);
  const curr = new Array<number>(shortStr.length + 1);

  for (let i = 0; i <= shortStr.length; i++) {
    prev[i] = i;
  }

  for (let j = 1; j <= longStr.length; j++) {
    curr[0] = j;
    const lj = longStr[j - 1];
    for (let i = 1; i <= shortStr.length; i++) {
      const cost = shortStr[i - 1] === lj ? 0 : 1;
      curr[i] = Math.min(
        prev[i] + 1,
        curr[i - 1] + 1,
        prev[i - 1] + cost,
      );
    }
    for (let i = 0; i <= shortStr.length; i++) {
      prev[i] = curr[i];
    }
  }
  return prev[shortStr.length];
}

function stripTrailingPunctuation(raw: string): string {
  let end = raw.length;
  while (end > 0) {
    const ch = raw[end - 1];
    if (ch === '.' || ch === ',' || ch === ';' || ch === ':' || ch === '!' || ch === '?' || ch === '\'' || ch === '"' || ch === ']' || ch === '>' || ch === '}') {
      end--;
    } else if (ch === ')') {
      const slice = raw.slice(0, end);
      const opens = (slice.match(/\(/g) ?? []).length;
      const closes = (slice.match(/\)/g) ?? []).length;
      if (closes > opens) {
        end--;
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return raw.slice(0, end);
}

// Explicit scheme URLs (http/https), www.* links, or bare domains with known TLDs.
const EXPLICIT_URL_RE = /https?:\/\/[^\s<>"'`)\]]+/gi;
const WWW_URL_RE = /(?:^|[\s([<"'])(www\.[^\s<>"'`)\]]+)/gi;
// Bounded bare-domain pattern supporting Unicode letters/confusables in host labels.
const BARE_DOMAIN_RE = /(?:^|[\s([<"'])((?:[a-z0-9\u00C0-\u05FF\uFF01-\uFF5E-]{1,63}\.){1,5}[a-z]{2,15}(?:\/[^\s<>"'`)\]]*)?)/gi;

function isBareDomainCandidate(candidate: string, fullText: string, index: number): boolean {
  if (candidate.includes('@')) return false;
  // Reject if directly preceded by @, /, or word char (e.g. email domain or path fragment)
  if (index > 0) {
    const prev = fullText[index - 1];
    if (prev === '@' || prev === '/' || /[a-z0-9._-]/i.test(prev)) {
      return false;
    }
  }
  const slashIdx = candidate.indexOf('/');
  const hostPart = (slashIdx === -1 ? candidate : candidate.slice(0, slashIdx)).toLowerCase();
  const labels = hostPart.split('.');
  if (labels.length < 2) return false;
  const tld = labels[labels.length - 1];
  if (!KNOWN_COMMON_TLDS.has(tld)) return false;
  // Reject pure version strings or short numbers
  if (labels.every((l) => /^\d+$/.test(l))) return false;
  // Avoid matching common file names like "report.in" unless it has a path or subdomain, or known suspicious TLD
  if (labels.some((l) => l.length === 0)) return false;
  if (tld === 'zip' || tld === 'mov') {
    // Only flag .zip/.mov as URLs if prefixed with www/scheme or containing hyphens/lure/multiple labels
    if (labels.length === 2 && !labels[0].includes('-')) return false;
  }
  return true;
}

export function extractUrls(text: string): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const covered: Array<[number, number]> = [];

  const isCovered = (start: number, end: number): boolean =>
    covered.some(([s, e]) => start < e && end > s);

  const add = (raw: string, start: number, end: number): void => {
    const cleaned = stripTrailingPunctuation(raw);
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      results.push(cleaned);
    }
    covered.push([start, start + cleaned.length]);
    void end;
  };

  EXPLICIT_URL_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = EXPLICIT_URL_RE.exec(text)) !== null) {
    add(m[0], m.index, m.index + m[0].length);
  }

  WWW_URL_RE.lastIndex = 0;
  while ((m = WWW_URL_RE.exec(text)) !== null) {
    const token = m[1];
    const start = m.index + m[0].indexOf(token);
    if (!isCovered(start, start + token.length)) {
      add(token, start, start + token.length);
    }
  }

  BARE_DOMAIN_RE.lastIndex = 0;
  while ((m = BARE_DOMAIN_RE.exec(text)) !== null) {
    const token = m[1];
    const start = m.index + m[0].indexOf(token);
    if (isCovered(start, start + token.length)) continue;
    if (isBareDomainCandidate(token, text, start)) {
      add(token, start, start + token.length);
    }
  }

  return results;
}

interface ParsedUrlParts {
  protocol: string;
  hasExplicitScheme: boolean;
  userInfo: string;
  rawHost: string;
  port: string;
  path: string;
  query: string;
}

function parseRawUrl(raw: string): ParsedUrlParts {
  let rest = raw.trim();
  let protocol = 'https:';
  let hasExplicitScheme = false;

  const schemeMatch = rest.match(/^([a-z][a-z0-9+.-]*):\/\//i);
  if (schemeMatch) {
    protocol = `${schemeMatch[1].toLowerCase()}:`;
    hasExplicitScheme = true;
    rest = rest.slice(schemeMatch[0].length);
  } else {
    protocol = 'none:';
  }

  // Split authority from path/query/hash
  let authEnd = rest.length;
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if (ch === '/' || ch === '?' || ch === '#') {
      authEnd = i;
      break;
    }
  }
  let authority = rest.slice(0, authEnd);
  const remainder = rest.slice(authEnd);

  let userInfo = '';
  const atIdx = authority.lastIndexOf('@');
  if (atIdx !== -1) {
    userInfo = authority.slice(0, atIdx);
    authority = authority.slice(atIdx + 1);
  }

  let rawHost = authority;
  let port = '';
  const colonIdx = authority.lastIndexOf(':');
  if (colonIdx !== -1 && !authority.endsWith(']')) {
    const maybePort = authority.slice(colonIdx + 1);
    if (/^\d{1,5}$/.test(maybePort)) {
      rawHost = authority.slice(0, colonIdx);
      port = maybePort;
    }
  }

  const hashIdx = remainder.indexOf('#');
  const noHash = hashIdx === -1 ? remainder : remainder.slice(0, hashIdx);
  const qIdx = noHash.indexOf('?');
  const path = qIdx === -1 ? noHash : noHash.slice(0, qIdx);
  const query = qIdx === -1 ? '' : noHash.slice(qIdx + 1);

  return {
    protocol,
    hasExplicitScheme,
    userInfo,
    rawHost: rawHost.replace(/\.$/, ''),
    port,
    path,
    query,
  };
}

function getRegistrableDomain(hostAscii: string): string {
  const labels = hostAscii.toLowerCase().split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const lastThree = labels.slice(-3).join('.');
  if (MULTI_PART_TLDS.has(lastThree) && labels.length >= 4) {
    return labels.slice(-4).join('.');
  }
  const lastTwo = labels.slice(-2).join('.');
  if (MULTI_PART_TLDS.has(lastTwo) && labels.length >= 3) {
    return labels.slice(-3).join('.');
  }
  return labels.slice(-2).join('.');
}

function isOfficialDomain(hostAscii: string, entry: BrandEntry): boolean {
  const lower = hostAscii.toLowerCase();
  return entry.officialDomains.some((d) => lower === d || lower.endsWith(`.${d}`));
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 83) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 45) return 'elevated';
  if (score >= 25) return 'guarded';
  return 'low';
}

function isIpv4(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function checkBrandImpersonation(
  asciiHost: string,
  hasHomoglyphs: boolean,
  hasLureKeyword: boolean,
): UrlFinding['impersonatedBrand'] | undefined {
  const registrable = getRegistrableDomain(asciiHost);
  const regLabels = registrable.split('.');
  const primaryLabel = regLabels[0] ?? '';
  const labels = asciiHost.toLowerCase().split('.').filter(Boolean);
  const subdomainLabels = labels.slice(0, Math.max(0, labels.length - regLabels.length));

  // If this exact host belongs to a brand's official domain (and has no Unicode homoglyphs), it's authentic.
  if (!hasHomoglyphs) {
    for (const entry of BRAND_REGISTRY) {
      if (isOfficialDomain(asciiHost, entry)) {
        return undefined;
      }
    }
  }

  // 1. Homoglyph exact match against brand token or official domain label
  if (hasHomoglyphs) {
    for (const entry of BRAND_REGISTRY) {
      const officialPrimary = entry.officialDomain.split('.')[0];
      const allTargets = new Set<string>([officialPrimary, ...entry.tokens]);
      for (const label of labels) {
        for (const variant of toSkeletonVariants(label)) {
          if (allTargets.has(variant) || (variant.length >= 4 && [...allTargets].some((t) => t.length >= 4 && levenshteinDistance(variant, t) <= 1))) {
            return {
              brand: entry.brand,
              officialDomain: entry.officialDomain,
              reason: 'homoglyph',
              distance: levenshteinDistance(variant, officialPrimary),
            };
          }
          for (const t of allTargets) {
            if (t.length >= 3 && variant.split('-').includes(t)) {
              return {
                brand: entry.brand,
                officialDomain: entry.officialDomain,
                reason: 'homoglyph',
              };
            }
          }
        }
      }
    }
  }

  // 2. Subdomain spoofing (e.g., sbi.secure-verify.xyz or paypal.com.evil.top)
  if (subdomainLabels.length > 0) {
    for (const entry of BRAND_REGISTRY) {
      for (const sub of subdomainLabels) {
        const subParts = sub.split('-');
        for (const variant of toSkeletonVariants(sub)) {
          const varParts = variant.split('-');
          if (entry.tokens.some((tok) => tok.length >= 3 && (variant === tok || varParts.includes(tok)))) {
            return {
              brand: entry.brand,
              officialDomain: entry.officialDomain,
              reason: 'subdomain_spoof',
            };
          }
        }
        if (subParts.some((p) => entry.tokens.includes(p))) {
          return {
            brand: entry.brand,
            officialDomain: entry.officialDomain,
            reason: 'subdomain_spoof',
          };
        }
      }
    }
  }

  // 3. Keyword lure in registrable primary label (e.g. sb1-kyc-verify.xyz, hdfc-update.top)
  const primaryParts = primaryLabel.split('-').filter(Boolean);
  if (primaryParts.length >= 2) {
    for (const entry of BRAND_REGISTRY) {
      for (const part of primaryParts) {
        for (const variant of toSkeletonVariants(part)) {
          if (entry.tokens.some((tok) => tok.length >= 3 && variant === tok)) {
            return {
              brand: entry.brand,
              officialDomain: entry.officialDomain,
              reason: 'keyword_lure',
            };
          }
          if (entry.tokens.some((tok) => tok.length >= 5 && levenshteinDistance(variant, tok) === 1)) {
            return {
              brand: entry.brand,
              officialDomain: entry.officialDomain,
              reason: 'keyword_lure',
              distance: 1,
            };
          }
        }
      }
    }
  }

  // 4. Direct typosquatting on primary label (distance 1-2 for brand length >= 4, or skeleton equality for 3-letter brands)
  for (const entry of BRAND_REGISTRY) {
    const candidates = new Set<string>([entry.officialDomain.split('.')[0], ...entry.tokens]);
    for (const variant of toSkeletonVariants(primaryLabel)) {
      for (const tok of candidates) {
        if (tok.length === 3 && variant === tok && !isOfficialDomain(asciiHost, entry)) {
          return {
            brand: entry.brand,
            officialDomain: entry.officialDomain,
            reason: hasLureKeyword ? 'keyword_lure' : 'typosquat',
            distance: levenshteinDistance(primaryLabel, tok),
          };
        }
        if (tok.length >= 4) {
          const maxDist = tok.length >= 6 ? 2 : 1;
          const dist = levenshteinDistance(variant, tok);
          if (dist === 0 && !isOfficialDomain(asciiHost, entry)) {
            return {
              brand: entry.brand,
              officialDomain: entry.officialDomain,
              reason: primaryLabel !== tok ? 'typosquat' : hasLureKeyword ? 'keyword_lure' : 'typosquat',
              distance: levenshteinDistance(primaryLabel, tok),
            };
          }
          if (dist >= 1 && dist <= maxDist && Math.abs(variant.length - tok.length) <= 2) {
            return {
              brand: entry.brand,
              officialDomain: entry.officialDomain,
              reason: 'typosquat',
              distance: dist,
            };
          }
        }
      }
    }
  }

  return undefined;
}

export function analyzeUrls(text: string): UrlFinding[] {
  const rawUrls = extractUrls(text);
  return rawUrls.map((raw) => analyzeSingleUrl(raw));
}

function analyzeSingleUrl(raw: string): UrlFinding {
  const parsed = parseRawUrl(raw);
  const rawHost = parsed.rawHost;
  const asciiHost = toUnicodeAscii(rawHost);
  const flags: UrlFinding['flags'] = [];

  const normalized = parsed.hasExplicitScheme
    ? `${parsed.protocol}//${parsed.userInfo ? `${parsed.userInfo}@` : ''}${rawHost}${parsed.port ? `:${parsed.port}` : ''}${parsed.path}${parsed.query ? `?${parsed.query}` : ''}`
    : `https://${rawHost}${parsed.port ? `:${parsed.port}` : ''}${parsed.path}${parsed.query ? `?${parsed.query}` : ''}`;

  const homoglyphs = detectHomoglyphs(rawHost);
  const hasHomoglyphs = homoglyphs.length > 0;
  const labels = asciiHost.split('.').filter(Boolean);
  const tld = labels.length > 1 ? labels[labels.length - 1] : '';
  const registrable = getRegistrableDomain(asciiHost);
  const primaryLabel = registrable.split('.')[0] ?? asciiHost;

  const isOfficial = !hasHomoglyphs && BRAND_REGISTRY.some((b) => isOfficialDomain(asciiHost, b));
  const entropy = shannonEntropy(primaryLabel.replace(/-/g, ''));

  let score = 0;

  if (isOfficial) {
    flags.push({
      code: 'VERIFIED_OFFICIAL_DOMAIN',
      label: 'Matches official brand domain',
      severity: 'info',
      detail: `${asciiHost} matches a known legitimate domain.`,
      weight: 0,
    });
  }

  // 1. Credential trick (`@` in authority)
  if (parsed.userInfo) {
    flags.push({
      code: 'CREDENTIAL_TRICK',
      label: 'Embedded @ credential trick',
      severity: 'danger',
      detail: `Uses "${parsed.userInfo}@" before the real destination host "${rawHost}" to disguise where the link actually goes.`,
      weight: 42,
    });
    score += 42;
  }

  // 2. Raw IPv4 address
  if (isIpv4(asciiHost)) {
    flags.push({
      code: 'RAW_IP',
      label: 'Raw IP address URL',
      severity: 'danger',
      detail: `Links directly to IP ${asciiHost} instead of a registered domain name.`,
      weight: 38,
    });
    score += 38;
  }

  // 3. Punycode
  if (rawHost.toLowerCase().includes('xn--')) {
    flags.push({
      code: 'PUNYCODE',
      label: 'Punycode (IDN) domain',
      severity: 'danger',
      detail: 'Encoded internationalized domain name (xn--) often used to impersonate trusted brands.',
      weight: 42,
    });
    score += 42;
  }

  // 4. Homoglyphs
  if (hasHomoglyphs) {
    const scripts = Array.from(new Set(homoglyphs.map((h) => h.script))).join(', ');
    const summary = homoglyphs.slice(0, 4).map((h) => `"${h.char}" (${h.codePoint} ≈ "${h.looksLike}")`).join(', ');
    flags.push({
      code: 'HOMOGLYPH',
      label: 'Lookalike Unicode characters',
      severity: 'danger',
      detail: `Contains non-ASCII confusable characters from ${scripts}: ${summary}.`,
      weight: 44,
    });
    score += 44;
  }

  // 5. URL shortener
  if (SHORTENER_DOMAINS.has(asciiHost)) {
    flags.push({
      code: 'SHORTENER',
      label: 'URL shortener hides destination',
      severity: 'warn',
      detail: `${asciiHost} masks the true destination URL until clicked.`,
      weight: 22,
    });
    score += 22;
  }

  // 6. Suspicious TLD
  if (!isOfficial && SUSPICIOUS_TLDS.has(tld)) {
    flags.push({
      code: 'SUSPICIOUS_TLD',
      label: `High-abuse TLD (.${tld})`,
      severity: 'warn',
      detail: `The .${tld} extension is frequently abused for disposable phishing domains.`,
      weight: 20,
    });
    score += 20;
  }

  // 7. No TLS (explicit HTTP)
  if (parsed.protocol === 'http:') {
    flags.push({
      code: 'NO_TLS',
      label: 'Unencrypted HTTP link',
      severity: 'warn',
      detail: 'Uses plain HTTP instead of encrypted HTTPS.',
      weight: 14,
    });
    score += 14;
  }

  // 8. Non-standard port
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    flags.push({
      code: 'NON_STANDARD_PORT',
      label: `Non-standard port (:${parsed.port})`,
      severity: 'warn',
      detail: `Web services for legitimate banks and brands almost never use port ${parsed.port}.`,
      weight: 20,
    });
    score += 20;
  }

  // 9. Deep subdomain chain
  if (!isOfficial && labels.length >= 4 && !isIpv4(asciiHost)) {
    flags.push({
      code: 'DEEP_SUBDOMAIN',
      label: 'Excessive subdomain depth',
      severity: 'warn',
      detail: `${labels.length} domain labels detected — often used to bury the real domain at the end.`,
      weight: 18,
    });
    score += 18;
  }

  // 10. Lure keywords in host
  const hostTokens = new Set(asciiHost.split(/[.-]/).filter(Boolean));
  const matchedLures = LURE_KEYWORDS.filter((kw) => hostTokens.has(kw));
  const hasLureKeyword = matchedLures.length > 0;
  if (!isOfficial && hasLureKeyword) {
    const w = Math.min(26, 12 + matchedLures.length * 5);
    flags.push({
      code: 'LURE_KEYWORD',
      label: 'Phishing lure keyword in domain',
      severity: matchedLures.length >= 2 ? 'danger' : 'warn',
      detail: `Suspicious action words in hostname: ${matchedLures.slice(0, 4).join(', ')}.`,
      weight: w,
    });
    score += w;
  }

  // 11. Hyphen abuse
  const hyphenCount = (primaryLabel.match(/-/g) ?? []).length;
  if (!isOfficial && (hyphenCount >= 3 || (hyphenCount >= 2 && hasLureKeyword))) {
    flags.push({
      code: 'HYPHEN_ABUSE',
      label: 'Excessive hyphens in domain',
      severity: 'warn',
      detail: 'Multiple hyphenated segments mimic official portals while registering a cheap lookalike.',
      weight: 10,
    });
    score += 10;
  }

  // 12. High Shannon entropy on host label
  if (!isOfficial && primaryLabel.length >= 8 && entropy > 3.65 && !isIpv4(asciiHost)) {
    flags.push({
      code: 'HIGH_ENTROPY',
      label: 'High randomness in domain name',
      severity: 'warn',
      detail: `Shannon entropy is ${entropy.toFixed(2)} bits/char (> 3.65), suggesting generated or throwaway infrastructure.`,
      weight: 16,
    });
    score += 16;
  }

  // 13. Long random-looking path/query
  const fullPath = `${parsed.path}${parsed.query ? `?${parsed.query}` : ''}`;
  const pathSegments = fullPath.split(/[/?&=]/).filter((seg) => seg.length >= 24);
  if (!isOfficial && pathSegments.some((seg) => shannonEntropy(seg) >= 3.9)) {
    flags.push({
      code: 'RANDOM_PATH',
      label: 'Long high-entropy path/query',
      severity: 'info',
      detail: 'Contains a long random-looking token often used for targeted tracking or single-use phishing links.',
      weight: 8,
    });
    score += 8;
  }

  // 14. Executable/APK direct download link
  if (/\.(apk|exe|scr|bat|msi)(?:$|[?#])/i.test(fullPath)) {
    flags.push({
      code: 'APK_DOWNLOAD',
      label: 'Direct app/executable download',
      severity: 'danger',
      detail: 'Direct download link for an installable package — major malware and remote-access takeover risk.',
      weight: 38,
    });
    score += 38;
  }

  // 15. Brand impersonation check
  const impersonatedBrand = checkBrandImpersonation(asciiHost, hasHomoglyphs, hasLureKeyword);
  if (impersonatedBrand) {
    const reasonLabel: Record<NonNullable<UrlFinding['impersonatedBrand']>['reason'], string> = {
      homoglyph: 'Homoglyph brand impersonation',
      subdomain_spoof: 'Subdomain brand spoofing',
      typosquat: 'Typosquatted brand domain',
      keyword_lure: 'Brand + lure keyword spoof',
    };
    const w = impersonatedBrand.reason === 'homoglyph' ? 48 : 46;
    flags.push({
      code: 'BRAND_IMPERSONATION',
      label: reasonLabel[impersonatedBrand.reason],
      severity: 'danger',
      detail: `Appears to impersonate ${impersonatedBrand.brand} (official: ${impersonatedBrand.officialDomain})${impersonatedBrand.distance !== undefined ? ` [edit distance: ${impersonatedBrand.distance}]` : ''}.`,
      weight: w,
    });
    score += w;
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));

  return {
    raw,
    normalized,
    host: rawHost,
    protocol: parsed.hasExplicitScheme ? parsed.protocol : 'https:',
    riskScore: clampedScore,
    riskLevel: scoreToLevel(clampedScore),
    entropy,
    flags,
    ...(impersonatedBrand ? { impersonatedBrand } : {}),
    homoglyphs,
  };
}
