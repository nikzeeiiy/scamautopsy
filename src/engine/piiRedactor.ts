import type { PiiItem, RedactionResult } from './types.ts';
import { extractUrls } from './urlForensics.ts';

interface Candidate extends PiiItem {
  priority: number;
}

const UPI_HANDLE_LIST =
  'ybl|ibl|axl|okaxis|okicici|oksbi|okhdfcbank|paytm|upi|apl|fbl|icici|sbi|hdfcbank|axisbank|kotak|jupiteraxis|sliceaxis|naviaxis|pingpay|postbank|barodampay|indianbank|unionbank|cnrb|pnb|indus|airtel|jio|freecharge|mobikwik|amazonpay|gpay|phonepe|waicici|wahdfcbank|wasbi|waaxis|tapicici|ikwik|timecosmos|pthdfc|ptsbi|ptaxis|ptyes|yesbank|bandhan|federal|hsbc|citi|dbs|rbl|idfc|idfcbank';

// Order of priority (lower number = higher priority when spans overlap)
const UPI_RE = new RegExp(`\\b[a-z0-9._-]{2,64}@(?:${UPI_HANDLE_LIST})\\b`, 'gi');
const EMAIL_RE = /\b[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,120}\.[a-z]{2,15}\b/gi;
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/g;
const AADHAAR_SPACED_RE = /\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b/g;
const AADHAAR_COMPACT_RE = /\b[2-9]\d{11}\b/g;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
const CARD_RE = /\b(?:\d{4}[ -]?){3}\d{1,7}\b/g;
const OTP_RE = /\b(?:otp|one[- ]?time password|mpin|pin|cvv|passcode|verification code|security code|secret code)(?:\s+(?:is|no\.?|number)\b)?\s*[:=-]?\s+(\d{4,8})\b/gi;
const ACCOUNT_RE = /\b(?:a\/c|acct\.?|account)(?:\s+(?:no\.?|number|#))?(?:\s+is\b)?\s*[:=-]?\s+([xX*]{2,10}\d{3,6}|\d{6,18})\b/gi;
const INTL_PHONE_RE = /(?<![\w])(?:\+\d{1,3}[\s.-]?)(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{1,4})?(?![\w])/g;
const IN_MOBILE_RE = /(?<![\dA-Za-z])(?:[6-9]\d{4}[\s-]\d{5}|[6-9]\d{9})(?![\dA-Za-z])/g;
const US_PHONE_RE = /(?<![\dA-Za-z])(?:\(\d{3}\)[\s.-]?|\d{3}[-.])\d{3}[-.]\d{4}(?![\dA-Za-z])/g;

function addMatches(
  text: string,
  regex: RegExp,
  type: PiiItem['type'],
  priority: number,
  maskFn: (match: string) => string,
  out: Candidate[],
  captureGroup = 0,
): void {
  regex.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (captureGroup > 0 && m[captureGroup] !== undefined) {
      const groupVal = m[captureGroup];
      const offsetInMatch = m[0].lastIndexOf(groupVal);
      if (offsetInMatch === -1) continue;
      const start = m.index + offsetInMatch;
      out.push({
        type,
        original: groupVal,
        masked: maskFn(groupVal),
        start,
        end: start + groupVal.length,
        priority,
      });
    } else {
      const val = m[0];
      out.push({
        type,
        original: val,
        masked: maskFn(val),
        start: m.index,
        end: m.index + val.length,
        priority,
      });
    }
  }
}

export function redactPii(text: string): RedactionResult {
  const candidates: Candidate[] = [];

  // 1. URLs (highest priority)
  const urls = extractUrls(text);
  for (const url of urls) {
    let searchFrom = 0;
    while (searchFrom < text.length) {
      const idx = text.indexOf(url, searchFrom);
      if (idx === -1) break;
      candidates.push({
        type: 'url',
        original: url,
        masked: '[REDACTED_LINK]',
        start: idx,
        end: idx + url.length,
        priority: 1,
      });
      searchFrom = idx + url.length;
    }
  }

  // 2. UPI IDs (checked BEFORE emails so name@ybl / user@okaxis label as 'upi')
  addMatches(text, UPI_RE, 'upi', 2, () => '[UPI_ID]', candidates);

  // 3. Email addresses
  addMatches(text, EMAIL_RE, 'email', 3, () => '[EMAIL]', candidates);

  // 4. Card numbers (13-19 digits with optional spaces/hyphens)
  CARD_RE.lastIndex = 0;
  let cm: RegExpExecArray | null;
  while ((cm = CARD_RE.exec(text)) !== null) {
    const raw = cm[0];
    const digits = raw.replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19) {
      const last4 = digits.slice(-4);
      candidates.push({
        type: 'card',
        original: raw,
        masked: `[CARD_${last4}]`,
        start: cm.index,
        end: cm.index + raw.length,
        priority: 4,
      });
    }
  }

  // 5. Government IDs (SSN, Aadhaar-like 12-digit, PAN)
  addMatches(text, SSN_RE, 'gov_id', 5, () => '[GOV_ID]', candidates);
  addMatches(text, AADHAAR_SPACED_RE, 'gov_id', 5, () => '[GOV_ID]', candidates);
  addMatches(text, AADHAAR_COMPACT_RE, 'gov_id', 5, () => '[GOV_ID]', candidates);
  addMatches(text, PAN_RE, 'gov_id', 5, () => '[GOV_ID]', candidates);

  // 6. Bank account numbers (explicitly labeled)
  addMatches(text, ACCOUNT_RE, 'account', 6, () => '[ACCOUNT_NO]', candidates, 1);

  // 7. Explicit OTP / PIN / CVV codes
  addMatches(text, OTP_RE, 'otp', 7, () => '[OTP_CODE]', candidates, 1);

  // 8. Phone numbers
  INTL_PHONE_RE.lastIndex = 0;
  let pm: RegExpExecArray | null;
  while ((pm = INTL_PHONE_RE.exec(text)) !== null) {
    const raw = pm[0].trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length >= 8 && digits.length <= 15) {
      const start = pm.index + pm[0].indexOf(raw);
      candidates.push({
        type: 'phone',
        original: raw,
        masked: '[PHONE]',
        start,
        end: start + raw.length,
        priority: 8,
      });
    }
  }
  addMatches(text, IN_MOBILE_RE, 'phone', 8, () => '[PHONE]', candidates);
  addMatches(text, US_PHONE_RE, 'phone', 8, () => '[PHONE]', candidates);

  // Resolve overlaps: higher priority (smaller number), then longer span, then earlier start
  candidates.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const lenDiff = (b.end - b.start) - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: PiiItem[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some((acc) => cand.start < acc.end && cand.end > acc.start);
    if (!overlaps) {
      accepted.push({
        type: cand.type,
        original: cand.original,
        masked: cand.masked,
        start: cand.start,
        end: cand.end,
      });
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  let redactedText = '';
  let cursor = 0;
  const counts: Record<string, number> = {};

  for (const item of accepted) {
    redactedText += text.slice(cursor, item.start) + item.masked;
    cursor = item.end;
    counts[item.type] = (counts[item.type] ?? 0) + 1;
  }
  redactedText += text.slice(cursor);

  return {
    redactedText,
    items: accepted,
    counts,
  };
}
