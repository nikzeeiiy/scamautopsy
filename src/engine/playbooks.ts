import type {
  ComplaintDraft,
  ForensicReport,
  Jurisdiction,
  PaymentSignal,
  ScamCategory,
  UrlFinding,
  VerificationPlaybook,
} from './types.ts';

interface JurisdictionMeta {
  value: Jurisdiction;
  label: string;
  helpline: string;
  portalName: string;
  portalUrl: string;
  channels: VerificationPlaybook['officialChannels'];
}

const JURISDICTION_MAP: Record<Jurisdiction, JurisdictionMeta> = {
  IN: {
    value: 'IN',
    label: 'India',
    helpline: '1930',
    portalName: 'National Cyber Crime Reporting Portal',
    portalUrl: 'https://cybercrime.gov.in',
    channels: [
      {
        name: 'National Cyber Crime Helpline',
        contact: '1930 (24x7 toll-free)',
        url: 'https://cybercrime.gov.in',
        purpose: 'Freeze stolen funds fast if money was transferred (golden hour).',
      },
      {
        name: 'Chakshu — Sanchar Saathi',
        contact: 'Report spam/fraud SMS & calls',
        url: 'https://sancharsaathi.gov.in/sfc/',
        purpose: 'Report suspected fraud numbers, KYC phishing SMS, and WhatsApp impersonators.',
      },
      {
        name: 'RBI Sachet Portal',
        contact: 'Online complaint filing',
        url: 'https://sachet.rbi.org.in',
        purpose: 'Report unauthorized deposit/investment schemes or illegal loan apps.',
      },
    ],
  },
  US: {
    value: 'US',
    label: 'United States',
    helpline: '911 (emergencies) / FTC online',
    portalName: 'FTC ReportFraud',
    portalUrl: 'https://reportfraud.ftc.gov',
    channels: [
      {
        name: 'FTC ReportFraud',
        contact: 'Online submission',
        url: 'https://reportfraud.ftc.gov',
        purpose: 'Report impersonation, phishing, fake jobs, and consumer fraud.',
      },
      {
        name: 'FBI IC3',
        contact: 'Online submission',
        url: 'https://www.ic3.gov',
        purpose: 'File cybercrime reports including wire/crypto fraud and extortion.',
      },
      {
        name: 'Emergency Services',
        contact: '911',
        purpose: 'Call immediately if someone threatens physical danger or you need urgent police confirmation.',
      },
    ],
  },
  UK: {
    value: 'UK',
    label: 'United Kingdom',
    helpline: '0300 123 2040 / SMS 7726',
    portalName: 'Action Fraud',
    portalUrl: 'https://www.actionfraud.police.uk',
    channels: [
      {
        name: 'Action Fraud',
        contact: '0300 123 2040',
        url: 'https://www.actionfraud.police.uk',
        purpose: 'Official UK national reporting center for fraud and cybercrime.',
      },
      {
        name: 'Spam SMS Reporting',
        contact: 'Forward SMS to 7726',
        purpose: 'Free carrier reporting to block phishing senders across UK networks.',
      },
      {
        name: 'Bank Fraud Stop-Line',
        contact: '159 (Stop Scams UK)',
        purpose: 'Connects directly to major UK banks if you suspect a bank impersonation call.',
      },
    ],
  },
  EU: {
    value: 'EU',
    label: 'European Union',
    helpline: '112 (emergency) / national cyber unit',
    portalName: 'Europol Report a Crime',
    portalUrl: 'https://www.europol.europa.eu/report-a-crime',
    channels: [
      {
        name: 'Europol Reporting Directory',
        contact: 'Member-state portal directory',
        url: 'https://www.europol.europa.eu/report-a-crime',
        purpose: 'Links directly to your national EU cybercrime reporting authority.',
      },
      {
        name: 'Your Bank Card Reverse Helpline',
        contact: 'Official number printed on your card',
        purpose: 'Request card/account freeze or chargeback immediately after unauthorized payment.',
      },
    ],
  },
  GLOBAL: {
    value: 'GLOBAL',
    label: 'Global / Other',
    helpline: 'Official bank card reverse helpline',
    portalName: 'Local Cybercrime Authority',
    portalUrl: 'https://www.interpol.int/en/Contacts',
    channels: [
      {
        name: 'Your Bank Card Reverse Helpline',
        contact: 'Number printed on the back of your card',
        purpose: 'Freeze compromised cards, block accounts, and dispute unauthorized charges.',
      },
      {
        name: 'Local Cybercrime / Police Authority',
        contact: 'Official national government portal',
        url: 'https://www.interpol.int/en/Contacts',
        purpose: 'File an official fraud record with transaction IDs, screenshots, and sender details.',
      },
    ],
  },
};

export function getJurisdictionOptions(): Array<{ value: Jurisdiction; label: string; helpline: string }> {
  return (Object.keys(JURISDICTION_MAP) as Jurisdiction[]).map((k) => ({
    value: JURISDICTION_MAP[k].value,
    label: JURISDICTION_MAP[k].label,
    helpline: JURISDICTION_MAP[k].helpline,
  }));
}

interface PlaybookTemplate {
  headline: string;
  immediateActions: string[];
  counterQuestions: VerificationPlaybook['counterQuestions'];
  neverDo: string[];
}

const CATEGORY_PLAYBOOKS: Partial<Record<ScamCategory, PlaybookTemplate>> = {
  digital_arrest: {
    headline: 'Hang up immediately — "Digital Arrest" does not exist in law.',
    immediateActions: [
      'End the phone/Skype/video call right now and do not answer follow-up callbacks.',
      'Tell a trusted family member or friend what happened immediately to break the isolation spell.',
      'Independently verify any supposed case by calling your local police station or national cyber helpline.',
      'If you already transferred money, call your bank and the cybercrime helpline within the first hour.',
    ],
    counterQuestions: [
      {
        question: 'Please state your full station address and send a physical summons via registered post.',
        whyItWorks: 'Real agencies follow written legal process and never conduct interrogations or arrests over Skype/WhatsApp.',
      },
      {
        question: 'I will call my local police station directly right now to verify your badge number.',
        whyItWorks: 'Scammers panic when you switch from their line to an independently verified number.',
      },
    ],
    neverDo: [
      'Never transfer savings into an "RBI", "audit", "escrow", or "safe verification" account.',
      'Never lock yourself in a room or stay continuously on camera.',
      'Never hide the call from family members or trusted colleagues.',
    ],
  },
  upi_qr_trap: {
    headline: 'Stop — scanning a QR code or entering a UPI PIN only SENDS money.',
    immediateActions: [
      'Decline any pending UPI collect request inside your payment app.',
      'Remind the sender to transfer directly to your verified phone number or UPI ID (receiving never needs a PIN).',
      'Block and report the buyer/caller on the marketplace and in your UPI app.',
    ],
    counterQuestions: [
      {
        question: 'If you are paying me, please send the money directly to my UPI ID — why do you need me to scan a QR code?',
        whyItWorks: 'Receiving money via UPI requires zero PIN entry, zero QR scan, and zero approval.',
      },
    ],
    neverDo: [
      'Never scan a QR code sent to you by a buyer, landlord, or refund agent.',
      'Never enter your UPI PIN to "accept", "receive", or "unlock" money.',
      'Never approve an unexpected collect request even if the note says "payment received".',
    ],
  },
  bank_kyc_phishing: {
    headline: 'Do NOT tap the link — open your bank app directly instead.',
    immediateActions: [
      'Close the message without clicking any embedded URL.',
      'Open your official banking app or type the bank website manually to check your real KYC status.',
      'If you already entered credentials on the link, reset your netbanking password immediately and call your bank.',
    ],
    counterQuestions: [
      {
        question: 'Can you note my request so I can complete KYC in person at my home branch?',
        whyItWorks: 'Banks always allow in-branch KYC; scammers insist on their throwaway link immediately.',
      },
    ],
    neverDo: [
      'Never submit OTPs, PAN, Aadhaar, card CVV, or netbanking passwords through an SMS link.',
      'Never trust lookalike domains with hyphens, misspelled bank names, or .xyz/.top/.click endings.',
    ],
  },
  utility_disconnect: {
    headline: 'Verify your real bill status in the official utility app — do not call the SMS number.',
    immediateActions: [
      'Open your official electricity/gas board app or payment app to view your actual due balance.',
      'Ignore tonight’s cutoff threat until verified directly on the utility portal.',
      'Do NOT install any APK or "bill update" app sent via SMS or WhatsApp.',
    ],
    counterQuestions: [
      {
        question: 'What is my exact consumer/account number and previous paid receipt date?',
        whyItWorks: 'Mass SMS scammers rarely know your real account details or last payment date.',
      },
    ],
    neverDo: [
      'Never call a personal mobile number listed in a disconnection SMS.',
      'Never download an APK or share your screen for a "₹10 verification bill payment".',
    ],
  },
  job_internship_scam: {
    headline: 'Legitimate employers NEVER ask you to deposit money to earn or withdraw salary.',
    immediateActions: [
      'Stop engaging on Telegram/WhatsApp and do not send any "prepaid task" or registration deposit.',
      'Verify the company’s official careers page and confirm the recruiter uses an authentic corporate domain.',
      'If you lost money on an escalated task, preserve all chat logs, UPI IDs, and transaction UTR numbers.',
    ],
    counterQuestions: [
      {
        question: 'Please email the formal offer letter from your official company domain listing the HR landline.',
        whyItWorks: 'Task scammers operate from disposable Telegram accounts and Gmail addresses.',
      },
    ],
    neverDo: [
      'Never pay registration, training, VIP task, or "tax to unlock withdrawal" fees.',
      'Never trust early small payouts (₹150–₹500) — they are bait to extract much larger deposits.',
    ],
  },
  courier_customs: {
    headline: 'Do NOT pay clearance fees or accept a transfer to "police/cybercrime".',
    immediateActions: [
      'Check your actual shipment status on the courier’s official app/site using your real tracking ID.',
      'Disconnect if the caller claims narcotics or passports were found in your parcel and threatens arrest.',
      'Block and report the number.',
    ],
    counterQuestions: [
      {
        question: 'What is the exact official consignment number and sender address on the physical airway bill?',
        whyItWorks: 'Scammers fabricate fake courier scripts without real shipment metadata.',
      },
    ],
    neverDo: [
      'Never allow an IVR or courier caller to "transfer you directly to police/CBI/customs".',
      'Never wire customs clearance fees to a personal bank account or UPI ID.',
    ],
  },
  remote_access_takeover: {
    headline: 'Uninstall remote-access apps and cut internet access if already installed.',
    immediateActions: [
      'Disconnect Wi-Fi/mobile data immediately if you already installed an unknown APK or remote app.',
      'Uninstall AnyDesk, TeamViewer, RustDesk, QuickSupport, or any sideloaded APK right away.',
      'From a separate clean device, change your bank/UPI/email passwords and notify your bank.',
    ],
    counterQuestions: [
      {
        question: 'Why does customer support need live control of my entire phone screen?',
        whyItWorks: 'Legitimate banks and utility providers never ask customers to install remote-control apps.',
      },
    ],
    neverDo: [
      'Never share a 9-digit AnyDesk/TeamViewer code with an incoming caller.',
      'Never disable Google Play Protect or enable "Install from unknown sources" for a caller.',
    ],
  },
  investment_crypto: {
    headline: 'Freeze any deposits — guaranteed daily returns and locked withdrawals are fraud signatures.',
    immediateActions: [
      'Do NOT send additional "tax" or "liquidity" fees to unlock an existing balance — scammers never release it.',
      'Check whether the platform is registered with your country’s official securities regulator.',
      'Save wallet addresses, transaction hashes, and group admin handles for cybercrime reporting.',
    ],
    counterQuestions: [
      {
        question: 'Please share your regulator license number so I can look it up on the official government registry.',
        whyItWorks: 'Fake VIP trading groups cannot provide a verifiable broker registration.',
      },
    ],
    neverDo: [
      'Never share your wallet seed phrase or private key with anyone.',
      'Never pay extra money to "unlock" or "withdraw" profits shown in an unverified app.',
    ],
  },
  rental_advance: {
    headline: 'Never pay a token, gate-pass, or refundable deposit before physically inspecting the property.',
    immediateActions: [
      'Refuse any "visiting card", "gate pass", or token deposit before walking inside the unit.',
      'Reverse-image search the listing photos to check if they were stolen from another portal.',
      'Verify ownership documents and meet the real owner or authorized broker in person.',
    ],
    counterQuestions: [
      {
        question: 'I will bring my ID and meet you or your local caretaker at the flat before sending any money.',
        whyItWorks: 'Fake overseas/army landlords always refuse in-person viewing without prior payment.',
      },
    ],
    neverDo: [
      'Never pay money to unlock a property visit or have keys "couriered" to you.',
      'Never trust scanned ID cards or military photos sent over WhatsApp as proof of ownership.',
    ],
  },
  impersonation_emergency: {
    headline: 'Pause and call the real person back on their PREVIOUS saved phone number.',
    immediateActions: [
      'Immediately call the family member or colleague on their old saved number — not the new one texting you.',
      'Use a private family safe-word or ask a specific personal question an AI voice clone or stranger cannot know.',
      'Stay calm for 60 seconds; genuine hospitals and police confirm emergencies through verifiable contacts.',
    ],
    counterQuestions: [
      {
        question: 'What was the name of our childhood pet / last restaurant we visited together?',
        whyItWorks: 'Stops AI voice clones and opportunistic text impersonators instantly.',
      },
    ],
    neverDo: [
      'Never wire money, buy gift cards, or send crypto to a brand-new number claiming an emergency.',
      'Never trust voice alone — short clips from social media are enough to clone a relative’s voice.',
    ],
  },
  delivery_phishing: {
    headline: 'Ignore the tracking link — check your actual orders inside the shopping or courier app.',
    immediateActions: [
      'Open the retailer or postal service app directly to confirm whether any package needs attention.',
      'Do not pay a "small redelivery fee" through an SMS link — those steal full card details.',
    ],
    counterQuestions: [
      {
        question: 'Which exact merchant and order number is this delivery for?',
        whyItWorks: 'Spray-and-pray delivery phishing texts omit merchant names and real order IDs.',
      },
    ],
    neverDo: [
      'Never enter debit/credit card numbers and OTPs to pay a tiny redelivery charge from an unknown link.',
    ],
  },
  account_takeover: {
    headline: 'Do NOT forward or read aloud the OTP or verification code.',
    immediateActions: [
      'Keep the code strictly to yourself and end the conversation.',
      'If you already shared a code, immediately change your password, revoke active sessions, and enable app-based 2FA.',
    ],
    counterQuestions: [
      {
        question: 'If you are really from support, why do you need the one-time code sent to my device?',
        whyItWorks: 'Real staff have zero legitimate need for your OTP or password reset code.',
      },
    ],
    neverDo: [
      'Never share an OTP, verification code, or recovery link even if the sender claims to be a friend who "sent it by mistake".',
    ],
  },
  likely_benign: {
    headline: 'No active threat found — keep standard digital hygiene.',
    immediateActions: [
      'No urgent protective action is required based on this analysis.',
      'Still avoid clicking unexpected links or sharing OTPs if a follow-up message changes tone.',
    ],
    counterQuestions: [
      {
        question: 'Does this request actually match what I was already expecting?',
        whyItWorks: 'Context checking catches subtle follow-on compromises even in calm conversations.',
      },
    ],
    neverDo: [
      'Never share your OTP, PIN, CVV, or password even when an alert looks familiar.',
    ],
  },
};

export function buildVerificationPlaybook(
  category: ScamCategory,
  jurisdiction: Jurisdiction,
  paymentSignals: PaymentSignal[] = [],
  urls: UrlFinding[] = [],
): VerificationPlaybook {
  const jMeta = JURISDICTION_MAP[jurisdiction] ?? JURISDICTION_MAP.GLOBAL;
  const base = CATEGORY_PLAYBOOKS[category] ?? {
    headline: 'Pause, do not comply yet, and verify through an independent official channel.',
    immediateActions: [
      'Stop replying until you verify the sender’s identity through a number or website you looked up yourself.',
      'Screenshot the conversation, sender profile, and any URLs or payment IDs before blocking.',
      'Ask a trusted friend or family member to read the message for a second opinion.',
    ],
    counterQuestions: [
      {
        question: 'Can you share verifiable official details so I can call you back via the main public switchboard?',
        whyItWorks: 'Scammers rely on urgency and control of the communication channel.',
      },
    ],
    neverDo: [
      'Never act under countdown pressure or secrecy demands.',
      'Never send money, gift cards, crypto, or OTPs to an unverified contact.',
    ],
  };

  const immediateActions = [...base.immediateActions];
  const neverDo = [...base.neverDo];

  // Context-aware additions for detected payment/URL traps
  if (paymentSignals.some((p) => p.channel === 'remote_access' || p.channel === 'apk_sideload') && category !== 'remote_access_takeover') {
    immediateActions.unshift('Do NOT install any APK, update file, or remote-access app (AnyDesk / TeamViewer / RustDesk) referenced here.');
  }
  if (paymentSignals.some((p) => p.channel === 'upi_qr') && category !== 'upi_qr_trap') {
    neverDo.unshift('Never scan a QR code or enter your UPI PIN to receive money or a refund.');
  }
  if (urls.some((u) => u.homoglyphs.length > 0)) {
    immediateActions.push('A link uses lookalike Unicode characters (homoglyphs) to disguise its real domain — do not open it.');
  }
  if (urls.some((u) => u.flags.some((f) => f.code === 'SHORTENER'))) {
    neverDo.push('Do not tap shortened links (e.g., bit.ly, tinyurl) from unsolicited senders.');
  }

  return {
    headline: base.headline,
    immediateActions: Array.from(new Set(immediateActions)),
    counterQuestions: base.counterQuestions,
    neverDo: Array.from(new Set(neverDo)),
    officialChannels: jMeta.channels,
  };
}

export function buildComplaintDraft(
  report: ForensicReport,
  includeRedacted = true,
): ComplaintDraft {
  const jMeta = JURISDICTION_MAP[report.jurisdiction] ?? JURISDICTION_MAP.GLOBAL;
  const excerpt = includeRedacted ? report.redaction.redactedText : report.inputText;
  const topTactics = report.tactics
    .slice(0, 4)
    .map((t) => `${t.tactic.replace(/_/g, ' ')} (${t.count}x)`)
    .join(', ') || 'none flagged';
  const flaggedUrls = report.urls.filter((u) => u.riskScore >= 25);
  const urlLines = flaggedUrls.length > 0
    ? flaggedUrls.map((u) => `  - ${u.raw} [risk ${u.riskScore}/100, host: ${u.host}]`).join('\n')
    : '  - None extracted';
  const paymentLines = report.paymentSignals.length > 0
    ? report.paymentSignals.map((p) => `  - ${p.label}`).join('\n')
    : '  - None explicitly matched';
  const senderDisplay = report.sender ? report.sender : 'Not provided';

  const subject = `Suspected ${report.primaryCategoryLabel} Report — Risk Score ${report.riskScore}/100`;

  const formalReport = [
    `To: ${jMeta.portalName} (${jMeta.portalUrl})`,
    `Date: ${report.timestamp}`,
    `Incident Category: ${report.primaryCategoryLabel}`,
    `Assessed Risk Level: ${report.riskLevel.toUpperCase()} (${report.riskScore}/100)`,
    `Channel: ${report.channel} | Reported Sender: ${senderDisplay}`,
    '',
    '1. Summary of Suspected Fraud',
    `I received a suspicious message flagged by local forensic analysis as probable ${report.primaryCategoryLabel}.`,
    `Observed manipulation tactics: ${topTactics}.`,
    '',
    '2. Suspicious Links / Domains',
    urlLines,
    '',
    '3. High-Risk Action / Payment Requests',
    paymentLines,
    '',
    `4. Message Excerpt (${includeRedacted ? 'PII-redacted' : 'unredacted'})`,
    '---',
    excerpt.trim(),
    '---',
    '',
    '5. Requested Action',
    'Please log this complaint, investigate the sender/destination identifiers, and advise on blocking or recovery steps.',
    '[Attach original screenshots, call logs, and transaction UTR/reference IDs if funds were sent.]',
  ].join('\n');

  const bankFreezeNote = [
    `URGENT FRAUD ALERT — Request to Freeze/Flag Transaction (${report.timestamp})`,
    `Suspected Scam Type: ${report.primaryCategoryLabel}`,
    `Helpline Reference: ${jMeta.helpline} / ${jMeta.portalName}`,
    '',
    'Dear Bank Fraud Team,',
    'I suspect an attempted or completed fraud involving the message below. Please immediately:',
    '  1. Check and hold/freeze any unauthorized transfer, UPI debit, or pending mandate.',
    '  2. Temporarily restrict compromised netbanking/UPI/card credentials if any OTP or link was interacted with.',
    '  3. Provide a dispute/complaint ticket number for my cybercrime report.',
    '',
    'Transaction UTR / Amount / Time: [Fill in if money was sent, otherwise write "No funds transferred — preventive report"]',
    `Sender / Phishing Indicator: ${flaggedUrls[0]?.raw ?? senderDisplay}`,
  ].join('\n');

  const familyAlertMessage = [
    `Heads up — I just checked a suspicious message and it scored ${report.riskScore}/100 (${report.riskLevel.toUpperCase()}) for "${report.primaryCategoryLabel}".`,
    `Key red flags: ${topTactics}.`,
    'Please do NOT click any links, scan QR codes to "receive" money, install remote-access apps, or share OTPs if you get something similar. Call the real person or official bank number directly first.',
  ].join('\n');

  return {
    jurisdiction: report.jurisdiction,
    portalName: jMeta.portalName,
    portalUrl: jMeta.portalUrl,
    helpline: jMeta.helpline,
    subject,
    formalReport,
    bankFreezeNote,
    familyAlertMessage,
  };
}
