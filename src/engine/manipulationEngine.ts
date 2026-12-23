import type {
  CategoryScore,
  EvidenceSpan,
  ManipulationTactic,
  PaymentSignal,
  RiskLevel,
  ScamCategory,
  TacticBreakdown,
  TacticMeta,
  UrlFinding,
} from './types.ts';

export const TACTIC_META: Record<ManipulationTactic, TacticMeta> = {
  urgency: {
    id: 'urgency',
    label: 'Artificial Urgency',
    shortLabel: 'Urgency',
    description: 'Compresses decision time so you act before verifying.',
    color: '#9A5B00',
    bgColor: '#FEF3C7',
    borderColor: '#D97706',
  },
  authority: {
    id: 'authority',
    label: 'Borrowed Authority',
    shortLabel: 'Authority',
    description: 'Invokes police, courts, regulators, or major brands to force compliance.',
    color: '#1E40AF',
    bgColor: '#DBEAFE',
    borderColor: '#3B82F6',
  },
  fear: {
    id: 'fear',
    label: 'Fear & Threat',
    shortLabel: 'Fear',
    description: 'Threatens arrest, account seizure, blackouts, or physical harm.',
    color: '#991B1B',
    bgColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  secrecy: {
    id: 'secrecy',
    label: 'Isolation & Secrecy',
    shortLabel: 'Secrecy',
    description: 'Prevents you from consulting family, friends, or real authorities.',
    color: '#701A3C',
    bgColor: '#FCE7F3',
    borderColor: '#BE185D',
  },
  greed: {
    id: 'greed',
    label: 'Reward & Greed Lure',
    shortLabel: 'Greed',
    description: 'Promises effortless daily profit, windfalls, refunds, or prizes.',
    color: '#6B5B00',
    bgColor: '#FEF9C3',
    borderColor: '#CA8A04',
  },
  advance_fee: {
    id: 'advance_fee',
    label: 'Advance-Fee Demand',
    shortLabel: 'Advance Fee',
    description: 'Demands upfront cash to unlock a parcel, job, deposit, or withdrawal.',
    color: '#9A3412',
    bgColor: '#FFEDD5',
    borderColor: '#EA580C',
  },
  emotional: {
    id: 'emotional',
    label: 'Emotional Leverage',
    shortLabel: 'Emotional',
    description: 'Exploits empathy, family panic, distress, or manufactured trust.',
    color: '#881337',
    bgColor: '#FFE4E6',
    borderColor: '#E11D48',
  },
  technical_trap: {
    id: 'technical_trap',
    label: 'Technical / Payment Trap',
    shortLabel: 'Tech Trap',
    description: 'Drives you to scan QR codes, share OTPs, sideload APKs, or grant screen control.',
    color: '#115E59',
    bgColor: '#CCFBF1',
    borderColor: '#0D9488',
  },
};

export const CATEGORY_LABELS: Record<ScamCategory, string> = {
  digital_arrest: 'Digital Arrest Extortion',
  upi_qr_trap: 'UPI / QR Receive Trap',
  bank_kyc_phishing: 'Bank KYC Phishing',
  job_internship_scam: 'Fake Job / Task Scam',
  courier_customs: 'Courier & Customs Extortion',
  utility_disconnect: 'Utility Disconnection SMS',
  remote_access_takeover: 'Remote-Access / APK Takeover',
  investment_crypto: 'Investment & Crypto Task Fraud',
  rental_advance: 'Rental Deposit / Gate-Pass Scam',
  impersonation_emergency: 'Emergency / Voice-Clone Impersonation',
  delivery_phishing: 'Parcel Redelivery Phishing',
  account_takeover: 'OTP / Account Takeover',
  general_social_engineering: 'Social Engineering Attempt',
  likely_benign: 'Likely Benign Communication',
};

interface SpanRule {
  id: string;
  tactic: ManipulationTactic;
  severity: 1 | 2 | 3;
  weight: number;
  regex: RegExp;
  explanation: string;
  skipIfNegated?: boolean;
}

const SPAN_RULES: SpanRule[] = [
  // URGENCY (9)
  {
    id: 'urg-immediate',
    tactic: 'urgency',
    severity: 2,
    weight: 8,
    regex: /\b(?:immediately|urgent(?:ly)?|right now|at once|asap|act now)\b/gi,
    explanation: 'Pushes for immediate action to bypass skeptical thinking.',
  },
  {
    id: 'urg-time-window',
    tactic: 'urgency',
    severity: 3,
    weight: 12,
    regex: /\b(?:within|in the next)\s+(?:\d{1,3}|one|two|three|five|ten|fifteen|twenty|thirty)\s*(?:min(?:ute)?s?|hrs?|hours?|days?)\b/gi,
    explanation: 'Imposes a tight countdown deadline to create panic.',
  },
  {
    id: 'urg-tonight-disconnect',
    tactic: 'urgency',
    severity: 3,
    weight: 12,
    regex: /\b(?:(?:by|before)\s+\d{1,2}[:.]\d{2}\s*(?:pm|am)|at\s+\d{1,2}[:.]\d{2}\s*(?:pm|am)?\s+(?:tonight|today)|tonight\s+at\s+\d{1,2}[:.]\d{2}\s*(?:pm|am)?)\b/gi,
    explanation: 'Cites a specific same-day cutoff time typical of disconnection/suspension scams.',
  },
  {
    id: 'urg-final-notice',
    tactic: 'urgency',
    severity: 2,
    weight: 10,
    regex: /\b(?:final notice|last warning|final warning|last chance|final reminder)\b/gi,
    explanation: 'Frames the message as a last-chance ultimatum.',
  },
  {
    id: 'urg-tonight',
    tactic: 'urgency',
    severity: 2,
    weight: 8,
    regex: /\b(?:tonight|today itself|before midnight|expires? (?:today|soon|in))\b/gi,
    explanation: 'Creates same-day time pressure so you do not wait for official confirmation.',
  },
  {
    id: 'urg-limited-slots',
    tactic: 'urgency',
    severity: 2,
    weight: 8,
    regex: /\b(?:only\s+\d{1,3}\s+(?:slots?|spots?|seats?)\s+left|limited\s+(?:time|slots?|offer)|hurry(?:\s+up)?)\b/gi,
    explanation: 'Artificial scarcity pressures quick sign-up or payment.',
  },
  {
    id: 'urg-respond-now',
    tactic: 'urgency',
    severity: 2,
    weight: 9,
    regex: /\b(?:respond|reply|pay|call|update|verify|complete)\s+(?:immediately|now|today|urgently|right away)\b/gi,
    explanation: 'Pairs a concrete demand with pressure to skip verification.',
  },
  {
    id: 'urg-non-compliance',
    tactic: 'urgency',
    severity: 2,
    weight: 9,
    regex: /\b(?:failure to (?:respond|comply|pay|update|verify)|avoid (?:suspension|arrest|disconnection|penalty|blocking))\b/gi,
    explanation: 'Threatens immediate punishment unless you obey promptly.',
  },
  {
    id: 'urg-fast-action',
    tactic: 'urgency',
    severity: 1,
    weight: 5,
    regex: /\b(?:don'?t delay|time sensitive|without delay|without fail)\b/gi,
    explanation: 'Subtle phrase nudging hasty action.',
  },

  // AUTHORITY (9)
  {
    id: 'auth-law-agency',
    tactic: 'authority',
    severity: 3,
    weight: 14,
    regex: /\b(?:CBI|Central Bureau of Investigation|Enforcement Directorate|ED officer|NCB|Narcotics Control Bureau|Interpol|FBI|Cyber\s*(?:Crime|Cell|Police)|Crime Branch|Mumbai Police|Delhi Police|Special Task Force|Homeland Security)\b/gi,
    explanation: 'Invokes high-fear law enforcement agencies to silence questioning.',
  },
  {
    id: 'auth-courts',
    tactic: 'authority',
    severity: 3,
    weight: 12,
    regex: /\b(?:Supreme Court|High Court|Magistrate|Judicial|Federal Court|Warrant Division|Public Prosecutor|DSP|DCP|ACP|Inspector\s+[A-Z][a-z]+)\b/gi,
    explanation: 'Uses judicial titles or court names to project unchallengeable authority.',
  },
  {
    id: 'auth-regulators',
    tactic: 'authority',
    severity: 2,
    weight: 10,
    regex: /\b(?:RBI|Reserve Bank of India|SEBI|TRAI|Income Tax Department|IRS|HMRC|UIDAI|Ministry of Finance|Dept\.? of Telecommunications|DOT)\b/gi,
    explanation: 'Name-drops a government regulator to legitimize threats or demands.',
  },
  {
    id: 'auth-customs',
    tactic: 'authority',
    severity: 2,
    weight: 11,
    regex: /\b(?:Customs (?:Department|Officer|Authority|Clearance)|Border Control|FedEx\s*(?:Security|Compliance)|DHL\s*(?:Security|Compliance)|India Post)\b/gi,
    explanation: 'Claims to be customs or courier security enforcing legal action.',
  },
  {
    id: 'auth-utility',
    tactic: 'authority',
    severity: 2,
    weight: 10,
    regex: /\b(?:electricity\s+(?:board|officer|department|office)|power\s+office|BESCOM|MSEDCL|TATA Power|Discom|utility\s+department)\b/gi,
    explanation: 'Claims official utility authority to force an urgent callback or APK install.',
  },
  {
    id: 'auth-case-id',
    tactic: 'authority',
    severity: 2,
    weight: 8,
    regex: /\b(?:case\s+(?:id|no\.?|number|#)|fir\s*(?:no\.?|number|#)|warrant\s+(?:id|no\.?|number)|reference\s*(?:id|no\.?)|badge\s*(?:id|no\.?))\s*[:#-]?\s*[A-Z0-9/-]{4,20}\b/gi,
    explanation: 'Fabricated case/FIR/warrant numbers make a fake call script sound procedural.',
  },
  {
    id: 'auth-hr-corp',
    tactic: 'authority',
    severity: 1,
    weight: 6,
    regex: /\b(?:HR\s+(?:Director|Manager|Department)|Hiring\s+Manager|Compliance\s+(?:Team|Officer|Department)|Fraud\s+(?:Department|Desk|Prevention)|Security\s+Team)\b/gi,
    explanation: 'Presents an official-sounding corporate title without verifiable sender identity.',
  },
  {
    id: 'auth-bank-brand',
    tactic: 'authority',
    severity: 1,
    weight: 6,
    regex: /\b(?:SBI|State Bank of India|HDFC(?:\s+Bank)?|ICICI(?:\s+Bank)?|Axis Bank|Kotak(?:\s+Bank)?|PayPal|Amazon|Flipkart|Microsoft|Apple)\s+(?:security|kyc|support|alert|team|desk|customer care|verification)\b/gi,
    explanation: 'Impersonates a trusted brand desk — always verify via the official app or card number.',
  },
  {
    id: 'auth-army-officer',
    tactic: 'authority',
    severity: 2,
    weight: 9,
    regex: /\b(?:army\s+officer|indian\s+army|defence\s+personnel|posted\s+at\s+the\s+border|military\s+base|CISF|CRPF|BSF)\b/gi,
    explanation: 'Scammers frequently impersonate military personnel to earn instant trust on marketplaces and rentals.',
  },

  // FEAR (9)
  {
    id: 'fear-digital-arrest',
    tactic: 'fear',
    severity: 3,
    weight: 18,
    regex: /\b(?:digital\s+arrest|virtual\s+arrest|under\s+arrest|under\s+surveillance|house\s+arrest|non[- ]?bailable\s+warrant|arrest\s+warrant)\b/gi,
    explanation: '"Digital arrest" does not exist in law — real police never arrest or interrogate via video call.',
  },
  {
    id: 'fear-money-laundering',
    tactic: 'fear',
    severity: 3,
    weight: 16,
    regex: /\b(?:money\s+laundering|PMLA|terror\s+funding|financial\s+fraud\s+case|illegal\s+transaction|black\s+money|frozen\s+for\s+investigation)\b/gi,
    explanation: 'Accuses the target of grave financial crimes to trigger shock and obedience.',
  },
  {
    id: 'fear-contraband',
    tactic: 'fear',
    severity: 3,
    weight: 16,
    regex: /\b(?:narcotics|illegal\s+(?:drugs?|items?|substances?|passports?)|MDMA|cocaine|heroin|contraband|seized\s+(?:by\s+customs|parcel|package)|fake\s+passports?)\b/gi,
    explanation: 'Claims contraband was tied to your ID or parcel to manufacture extreme panic.',
  },
  {
    id: 'fear-power-cut',
    tactic: 'fear',
    severity: 3,
    weight: 14,
    regex: /\b(?:electricity|power(?:\s+supply)?|gas|water|sim\s+card|mobile\s+number)\s+(?:will\s+be|shall\s+be|is\s+being|going\s+to\s+be)?\s*(?:disconnected|cut\s+off|terminated|deactivated)\b/gi,
    explanation: 'Threatens sudden disconnection of an essential service to force hasty action.',
  },
  {
    id: 'fear-account-block',
    tactic: 'fear',
    severity: 2,
    weight: 12,
    regex: /\b(?:account|card|upi|netbanking|wallet|pan|kyc|access)\s+(?:will\s+be|has\s+been|is|may\s+be)\s+(?:blocked|suspended|frozen|deactivated|closed|locked|restricted|terminated)\b/gi,
    explanation: 'Threatens account lockout to steer you onto a phishing link.',
  },
  {
    id: 'fear-legal-action',
    tactic: 'fear',
    severity: 2,
    weight: 12,
    regex: /\b(?:legal\s+action|criminal\s+(?:case|charges?|proceedings?)|prosecution|imprisonment|jail\s+term|in\s+custody|court\s+summons|blacklisted|penalty\s+of|heavy\s+fine)\b/gi,
    explanation: 'Threatens prosecution, jail, or fines to deter you from hanging up.',
  },
  {
    id: 'fear-sim-block',
    tactic: 'fear',
    severity: 2,
    weight: 11,
    regex: /\b(?:your\s+(?:aadhaar|number|sim|identity|bank\s+account)\s+(?:has\s+been|is)\s+(?:misused|linked\s+to|compromised|flagged|used\s+for))\b/gi,
    explanation: 'Frames your identity as compromised in an ongoing crime.',
  },
  {
    id: 'fear-medical-emergency',
    tactic: 'fear',
    severity: 3,
    weight: 14,
    regex: /\b(?:car\s+accident|bad\s+accident|in\s+the\s+hospital|in\s+(?:the\s+)?ICU|emergency\s+room|surgery\s+(?:now|tonight|urgently)|arrested\s+tonight|in\s+bail\s+trouble|bleeding)\b/gi,
    explanation: 'Staged medical or legal crisis meant to overwhelm parental or family judgment.',
  },
  {
    id: 'fear-unauthorized-generic',
    tactic: 'fear',
    severity: 2,
    weight: 9,
    regex: /\b(?:unauthorized\s+(?:access|attempt|login)|account\s+compromised|suspicious\s+activity\s+detected|hacked\s+into)\b/gi,
    explanation: 'Signals a breach to motivate hasty password or OTP entry.',
    skipIfNegated: true,
  },

  // SECRECY (7)
  {
    id: 'sec-tell-no-one',
    tactic: 'secrecy',
    severity: 3,
    weight: 18,
    regex: /\b(?:do\s+not|don'?t|must\s+not|never)\s+(?:tell|inform|discuss\s+with|speak\s+to|contact|share\s+this\s+with)\s+(?:anyone|anybody|no\s+one|family|your\s+family|friends?|spouse|relatives?|police|bank|neighbors?)\b/gi,
    explanation: 'Direct demand for silence — the #1 signature of high-value coercion scams.',
  },
  {
    id: 'sec-no-one-wording',
    tactic: 'secrecy',
    severity: 3,
    weight: 16,
    regex: /\b(?:tell\s+no\s+one|keep\s+(?:this|it)\s+(?:strictly\s+)?(?:secret|confidential|between\s+us|private)|secret\s+investigation|confidential\s+investigation)\b/gi,
    explanation: 'Uses "confidentiality" as a pretext to isolate you from anyone who could spot the scam.',
  },
  {
    id: 'sec-stay-on-call',
    tactic: 'secrecy',
    severity: 3,
    weight: 18,
    regex: /\b(?:do\s+not|don'?t|must\s+not)\s+(?:disconnect|hang\s+up|end\s+the\s+call|leave\s+the\s+(?:call|camera|room)|cut\s+the\s+call|turn\s+off\s+(?:your\s+)?camera)\b/gi,
    explanation: 'Refusing to let you hang up is a classic psychological entrapment tactic.',
  },
  {
    id: 'sec-remain-video',
    tactic: 'secrecy',
    severity: 3,
    weight: 14,
    regex: /\b(?:stay\s+(?:on\s+the\s+line|online|on\s+(?:this\s+)?(?:skype|video|zoom|whatsapp)\s+call)|keep\s+your\s+camera\s+on|remain\s+visible\s+on\s+camera)\b/gi,
    explanation: 'Forces continuous monitoring to prevent you from verifying independently.',
  },
  {
    id: 'sec-isolate-room',
    tactic: 'secrecy',
    severity: 3,
    weight: 14,
    regex: /\b(?:lock\s+the\s+door|sit\s+alone|go\s+to\s+a\s+private\s+room|no\s+one\s+else\s+(?:in|around)\s+the\s+room|close\s+the\s+door)\b/gi,
    explanation: 'Physical isolation removes bystanders who would immediately recognize the fraud.',
  },
  {
    id: 'sec-nda-threat',
    tactic: 'secrecy',
    severity: 2,
    weight: 12,
    regex: /\b(?:strict\s+confidentiality|non[- ]?disclosure|official\s+secrets\s+act|breach\s+of\s+secrecy|national\s+security\s+matter)\b/gi,
    explanation: 'Threatens legal penalties for talking about the message with others.',
  },
  {
    id: 'sec-switch-private',
    tactic: 'secrecy',
    severity: 2,
    weight: 10,
    regex: /\b(?:don'?t\s+(?:call|go\s+to)\s+(?:the\s+)?(?:bank|branch|office)|keep\s+off\s+the\s+record|do\s+not\s+mention\s+this)\b/gi,
    explanation: 'Discourages verifying with real institutions or leaving a paper trail.',
  },

  // GREED (8)
  {
    id: 'greed-daily-income',
    tactic: 'greed',
    severity: 3,
    weight: 13,
    regex: /\b(?:earn|make)\s+(?:₹|rs\.?|inr|\$|usd|£|€)?\s*\d[\d,.]*\s*(?:k)?\s*(?:per\s*day|\/day|daily|every\s*day|per\s*hour|weekly)\b/gi,
    explanation: 'Promises unrealistically high recurring income for minimal effort.',
  },
  {
    id: 'greed-guaranteed',
    tactic: 'greed',
    severity: 3,
    weight: 14,
    regex: /\b(?:guaranteed\s+(?:returns?|profit|income|earnings)|100%\s+(?:safe|risk[- ]?free|guaranteed|profit)|fixed\s+daily\s+(?:return|profit)|risk[- ]?free\s+(?:trading|investment|profit))\b/gi,
    explanation: 'No legitimate investment guarantees risk-free fixed returns.',
  },
  {
    id: 'greed-double-money',
    tactic: 'greed',
    severity: 3,
    weight: 16,
    regex: /\b(?:double\s+your\s+(?:money|crypto|investment|deposit)|(?:2x|3x|5x|10x)\s+(?:return|profit|within))\b/gi,
    explanation: 'Classic doubling/multiplier lure used in crypto and task scams.',
  },
  {
    id: 'greed-prize-lottery',
    tactic: 'greed',
    severity: 3,
    weight: 14,
    regex: /\b(?:congratulations!?\s+(?:you\s+(?:have\s+)?won|you\s+are\s+selected)|won\s+(?:a\s+)?(?:lottery|prize|jackpot|cashback|₹|rs\.?|\$)|lucky\s+(?:winner|draw)|claim\s+your\s+(?:prize|reward|bonus|refund))\b/gi,
    explanation: 'Unsolicited prize or windfall claims hook targets into paying release fees.',
  },
  {
    id: 'greed-easy-tasks',
    tactic: 'greed',
    severity: 2,
    weight: 12,
    regex: /\b(?:like\s+(?:youtube|instagram|google)\s+(?:videos?|posts?|reviews?)|simple\s+(?:online\s+)?tasks?|part[- ]?time\s+(?:online|mobile|wfh)\s+job|work\s+from\s+home\s+(?:job|opportunity))\b/gi,
    explanation: 'Easy engagement tasks are the standard bait funnel for prepaid task scams.',
  },
  {
    id: 'greed-vip-signal',
    tactic: 'greed',
    severity: 2,
    weight: 12,
    regex: /\b(?:vip\s+(?:group|trading|signal|merchant|task|club)|insider\s+(?:tips?|signals?)|merchant\s+task|prepaid\s+task|premium\s+task)\b/gi,
    explanation: 'VIP trading/task tiers pressure escalating deposits before blocking withdrawals.',
  },
  {
    id: 'greed-refund-lure',
    tactic: 'greed',
    severity: 2,
    weight: 10,
    regex: /\b(?:receive\s+(?:your\s+)?(?:payment|refund|cashback|₹|rs\.?|\$)|instant\s+(?:refund|cashback|payout|withdrawal)|bonus\s+(?:credited|unlocked|waiting))\b/gi,
    explanation: 'Frames a trap transaction as incoming money you are about to receive.',
  },
  {
    id: 'greed-salary-bait',
    tactic: 'greed',
    severity: 1,
    weight: 7,
    regex: /\b(?:no\s+experience\s+(?:required|needed)|only\s+\d{1,2}\s*(?:mins?|minutes?|hrs?|hours?)\s+(?:a\s+day|daily)|instant\s+joining)\b/gi,
    explanation: 'Low effort + instant onboarding is commonly used to lure job-scam victims.',
  },

  // ADVANCE FEE (8)
  {
    id: 'adv-reg-fee',
    tactic: 'advance_fee',
    severity: 3,
    weight: 16,
    regex: /\b(?:registration|processing|joining|onboarding|training|document|verification|clearance|customs|redelivery|release)\s+(?:fee|charges?|amount|cost|tax)\b/gi,
    explanation: 'Demands an upfront fee before granting a job, parcel, refund, or payout.',
  },
  {
    id: 'adv-refundable',
    tactic: 'advance_fee',
    severity: 3,
    weight: 15,
    regex: /\b(?:refundable\s+(?:deposit|fee|amount|security|charge)|fully\s+refundable|refunded\s+(?:after|immediately|once|during\s+visit))\b/gi,
    explanation: 'Calling a payment "refundable" lowers resistance to an irreversible transfer.',
  },
  {
    id: 'adv-token-deposit',
    tactic: 'advance_fee',
    severity: 3,
    weight: 16,
    regex: /\b(?:token\s+(?:amount|money|deposit|fee|advance)|gate\s*pass\s+(?:charge|fee|deposit)|visiting\s+(?:charge|fee|card)|booking\s+amount\s+before\s+(?:visit|viewing))\b/gi,
    explanation: 'Rental scammers demand a "gate pass" or token deposit before letting you see the property.',
  },
  {
    id: 'adv-security-deposit',
    tactic: 'advance_fee',
    severity: 2,
    weight: 11,
    regex: /\b(?:security\s+deposit|advance\s+(?:payment|deposit|amount)|pay\s+(?:a\s+)?(?:small\s+)?(?:fee|amount)\s+(?:first|to\s+(?:unlock|activate|confirm|receive)))\b/gi,
    explanation: 'Requests advance money before delivering what was promised.',
  },
  {
    id: 'adv-safe-account',
    tactic: 'advance_fee',
    severity: 3,
    weight: 20,
    regex: /\b(?:safe\s+(?:custody\s+)?account|verification\s+account|rbi\s+(?:audit|verification|escrow)\s+account|transfer\s+(?:funds|money|your\s+savings)\s+for\s+(?:verification|audit|clearance)|bail\s+amount|settlement\s+amount)\b/gi,
    explanation: 'No police agency, court, or RBI ever asks you to transfer savings into a "verification account".',
  },
  {
    id: 'adv-recharge-task',
    tactic: 'advance_fee',
    severity: 3,
    weight: 15,
    regex: /\b(?:top[- ]?up|recharge)\s+(?:your\s+)?(?:wallet|account|task|balance)\s+(?:to\s+(?:unlock|withdraw|complete|continue)|with\s+(?:₹|rs\.?|\$|usdt))?\b/gi,
    explanation: 'Task-scam escalation: requires depositing cash to unlock frozen virtual earnings.',
  },
  {
    id: 'adv-withdraw-tax',
    tactic: 'advance_fee',
    severity: 3,
    weight: 15,
    regex: /\b(?:pay\s+(?:tax|gst|commission|fee)\s+(?:before|to)\s+withdraw(?:al|ing)?|unlock\s+(?:your\s+)?withdrawal|account\s+upgrade\s+fee)\b/gi,
    explanation: 'Real platforms deduct fees from your balance; they never demand fresh cash to unlock withdrawals.',
  },
  {
    id: 'adv-keys-courier',
    tactic: 'advance_fee',
    severity: 3,
    weight: 14,
    regex: /\b(?:keys?\s+(?:by|via)\s+courier|(?:courier|ship|mail)\s+(?:the\s+)?keys?(?:\s+(?:for\s+inspection|after\s+(?:payment|deposit)))?|send\s+(?:the\s+)?keys?\s+after\s+(?:payment|deposit))\b/gi,
    explanation: 'Classic overseas landlord pretext: promising to mail or ship keys after receiving an advance.',
  },
  {
    id: 'urg-buyers-waiting',
    tactic: 'urgency',
    severity: 2,
    weight: 11,
    regex: /\b(?:many\s+(?:buyers|tenants|people|families)\s+(?:are\s+)?(?:waiting|interested)|other\s+(?:buyers|tenants)\s+ready\s+to\s+pay)\b/gi,
    explanation: 'Artificial competition pressure pushes victims to pay a deposit before verifying.',
  },

  // EMOTIONAL (7)
  {
    id: 'emo-family-new-num',
    tactic: 'emotional',
    severity: 3,
    weight: 14,
    regex: /\b(?:hi|hey|hello)?\s*(?:mom|mum|dad|papa|maa|mamma|bhai|didi|uncle|aunty|sweetheart)[,.!]?\s+(?:this\s+is|it'?s)\s+(?:me|my\s+new\s+number|your\s+(?:son|daughter))\b/gi,
    explanation: 'Classic family impersonation opening designed to skip voice/number verification.',
  },
  {
    id: 'emo-phone-broken',
    tactic: 'emotional',
    severity: 3,
    weight: 14,
    regex: /\b(?:my\s+(?:old\s+)?phone\s+(?:is\s+)?(?:broken|lost|stolen|damaged|dead)|dropped\s+my\s+phone|using\s+(?:a\s+)?(?:friend'?s|temporary|new)\s+(?:phone|number))\b/gi,
    explanation: 'Explains why the sender is texting from an unfamiliar number and avoids a real voice call.',
  },
  {
    id: 'emo-pleading',
    tactic: 'emotional',
    severity: 2,
    weight: 10,
    regex: /\b(?:please\s+(?:help\s+me|don'?t\s+let\s+me\s+down|save\s+me|send\s+it\s+fast)|i'?m\s+(?:scared|crying|shaking|desperate|begging|in\s+big\s+trouble)|only\s+person\s+i\s+can\s+(?:call|trust))\b/gi,
    explanation: 'High emotional distress makes you act on instinct instead of checking independently.',
  },
  {
    id: 'emo-new-number-pay',
    tactic: 'emotional',
    severity: 2,
    weight: 10,
    regex: /\b(?:save\s+(?:this|my)\s+new\s+number|can'?t\s+talk\s+right\s+now|can'?t\s+receive\s+calls?\s+right\s+now|don'?t\s+call\s+my\s+old\s+number)\b/gi,
    explanation: 'Blocks you from verifying via the real person’s existing contact.',
  },
  {
    id: 'emo-overseas-story',
    tactic: 'emotional',
    severity: 2,
    weight: 10,
    regex: /\b(?:currently\s+(?:abroad|overseas|in\s+london|in\s+dubai|out\s+of\s+country|posted\s+outside)|transferred\s+abroad|shifted\s+to\s+(?:uk|us|dubai|singapore))\b/gi,
    explanation: 'Common excuse for why a "landlord" or "seller" cannot meet in person.',
  },
  {
    id: 'emo-trust-me',
    tactic: 'emotional',
    severity: 1,
    weight: 6,
    regex: /\b(?:trust\s+me|i\s+promise\s+you|you\s+have\s+my\s+word|honest\s+tenant|good\s+family\s+only|god\s+bless)\b/gi,
    explanation: 'Over-emphasizing honesty and trust is a social-engineering rapport builder.',
  },
  {
    id: 'emo-pay-back',
    tactic: 'emotional',
    severity: 2,
    weight: 9,
    regex: /\b(?:i'?ll\s+pay\s+(?:you\s+)?back\s+(?:tomorrow|tonight|soon|as\s+soon\s+as)|pay\s+for\s+me\s+(?:now|right\s+now))\b/gi,
    explanation: 'Reduces hesitation by promising quick repayment once the emergency passes.',
  },

  // TECHNICAL TRAP (10)
  {
    id: 'tech-qr-receive',
    tactic: 'technical_trap',
    severity: 3,
    weight: 20,
    regex: /\b(?:scan\s+(?:the|this|my)?\s*qr(?:\s+code)?\s+(?:to\s+(?:receive|get|accept|claim)|for\s+(?:refund|payment|receiving))|qr\s+code\s+to\s+(?:receive|get|credit|refund))\b/gi,
    explanation: 'You NEVER need to scan a QR code or enter a PIN to RECEIVE money — QR codes only debit your account.',
  },
  {
    id: 'tech-enter-pin-receive',
    tactic: 'technical_trap',
    severity: 3,
    weight: 20,
    regex: /\b(?:enter\s+(?:your\s+)?(?:upi\s+)?pin\s+(?:to\s+(?:receive|get|accept|claim|verify|refund))|upi\s+pin\s+for\s+(?:refund|receiving|credit))\b/gi,
    explanation: 'Entering a UPI PIN ALWAYS sends money out — it never credits a refund or sale payment.',
  },
  {
    id: 'tech-collect-request',
    tactic: 'technical_trap',
    severity: 3,
    weight: 16,
    regex: /\b(?:approve\s+(?:the\s+)?(?:collect|payment|upi)\s+request|accept\s+(?:the\s+)?request\s+in\s+(?:phonepe|gpay|paytm|upi)|sent\s+a\s+collect\s+request)\b/gi,
    explanation: 'Approving a UPI collect request debits your account instead of paying you.',
  },
  {
    id: 'tech-remote-app',
    tactic: 'technical_trap',
    severity: 3,
    weight: 22,
    regex: /\b(?:AnyDesk|TeamViewer|QuickSupport|RustDesk|AeroAdmin|Alpemix|Supremo|Screen\s*Share|Splashtop|Zoho\s+Assist|AirDroid)\b/gi,
    explanation: 'Remote-access apps hand full live control of your phone/bank apps and OTPs to the caller.',
  },
  {
    id: 'tech-apk-sideload',
    tactic: 'technical_trap',
    severity: 3,
    weight: 22,
    regex: /\b(?:\.apk\b|install\s+(?:the\s+|this\s+)?(?:app|file|update)\s+(?:from|via)\s+(?:the\s+)?(?:link|whatsapp|telegram|here)|disable\s+play\s+protect|allow\s+unknown\s+sources|sideload)\b/gi,
    explanation: 'Sideloaded APK files can steal SMS OTPs, intercept UPI PINs, and hijack your device.',
  },
  {
    id: 'tech-share-otp',
    tactic: 'technical_trap',
    severity: 3,
    weight: 20,
    regex: /\b(?:share|send|read|tell\s+me|forward|provide|give\s+me|type|enter|confirm\s+with)\s+(?:me\s+)?(?:your\s+|the\s+)?(?:\d[- ]?digit\s+)?(?:otp|one[- ]?time\s+password|cvv|mpin|upi\s+pin|atm\s+pin|verification\s+code|security\s+code)\b/gi,
    explanation: 'Legitimate staff never ask you to share an OTP, CVV, MPIN, or verification code.',
    skipIfNegated: true,
  },
  {
    id: 'tech-crypto-wallet',
    tactic: 'technical_trap',
    severity: 3,
    weight: 18,
    regex: /\b(?:seed\s+phrase|recovery\s+phrase|private\s+key|USDT|TRC[- ]?20|ERC[- ]?20|send\s+(?:bitcoin|btc|eth|crypto|usdt)|crypto\s+wallet\s+address)\b/gi,
    explanation: 'Crypto transfers are irreversible and seed phrases grant total ownership of your wallet.',
  },
  {
    id: 'tech-gift-card',
    tactic: 'technical_trap',
    severity: 3,
    weight: 18,
    regex: /\b(?:apple|itunes|google\s+play|steam|amazon|target|walmart|razer)\s+gift\s+cards?\b/gi,
    explanation: 'No government agency, utility, or boss ever settles real debts with gift cards.',
  },
  {
    id: 'tech-click-kyc-link',
    tactic: 'technical_trap',
    severity: 2,
    weight: 12,
    regex: /\b(?:click\s+(?:the\s+|this\s+|on\s+)?(?:link|here|below)\s+(?:to\s+)?(?:update|verify|complete|unlock|reactivate|claim|submit)|update\s+(?:your\s+)?(?:kyc|pan)\s+(?:online|immediately|now|here))\b/gi,
    explanation: 'Directs you to an embedded link instead of asking you to open your official banking app.',
  },
  {
    id: 'tech-telegram-redirect',
    tactic: 'technical_trap',
    severity: 2,
    weight: 11,
    regex: /\b(?:join\s+(?:our\s+|my\s+|the\s+)?(?:telegram|whatsapp)\s+(?:group|channel)|message\s+(?:me|us|hr|receptionist)\s+on\s+(?:telegram|whatsapp)|switch\s+to\s+(?:skype|telegram|whatsapp\s+video))\b/gi,
    explanation: 'Moves victims off traceable channels onto encrypted chat or video apps run by scammers.',
  },
];

interface PaymentRule {
  id: string;
  channel: PaymentSignal['channel'];
  label: string;
  severity: PaymentSignal['severity'];
  weight: number;
  regex: RegExp;
  explanation: string;
  skipIfNegated?: boolean;
}

const PAYMENT_RULES: PaymentRule[] = [
  {
    id: 'pay-upi-qr',
    channel: 'upi_qr',
    label: 'UPI / QR receive or PIN trap',
    severity: 'danger',
    weight: 26,
    regex: /\b(?:scan\s+(?:the|this|my)?\s*qr(?:\s+code)?|enter\s+(?:your\s+)?(?:upi\s+)?pin\s+to\s+(?:receive|get|accept|refund)|collect\s+request|approve\s+(?:the\s+)?request\s+in\s+(?:phonepe|gpay|paytm|upi)|qr\s+code\s+to\s+(?:receive|get|refund))\b/i,
    explanation: 'Scanning a QR code or entering a UPI PIN always debits money — it can never receive a payment or refund.',
  },
  {
    id: 'pay-remote-access',
    channel: 'remote_access',
    label: 'Remote-access app requested',
    severity: 'danger',
    weight: 28,
    regex: /\b(?:AnyDesk|TeamViewer|QuickSupport|RustDesk|AeroAdmin|Supremo|Splashtop|Zoho\s+Assist|AirDroid|screen\s*shar(?:e|ing))\b/i,
    explanation: 'Allows an attacker to view your screen, steal OTPs, and operate your banking apps live.',
  },
  {
    id: 'pay-apk-sideload',
    channel: 'apk_sideload',
    label: 'APK / sideloaded app install',
    severity: 'danger',
    weight: 28,
    regex: /\b(?:\.apk\b|download\s+(?:the\s+|this\s+)?(?:update\s+)?(?:app|file)\s+from|install\s+(?:the\s+|this\s+)?(?:app|apk)|disable\s+play\s+protect|unknown\s+sources)\b/i,
    explanation: 'Unofficial APKs frequently contain SMS-stealing trojans that drain bank and UPI accounts.',
  },
  {
    id: 'pay-otp-pin',
    channel: 'otp_pin',
    label: 'OTP / PIN / CVV request',
    severity: 'danger',
    weight: 26,
    regex: /\b(?:share|send|read|tell\s+me|forward|provide|give\s+me|submit|enter|confirm\s+with)\s+(?:me\s+)?(?:your\s+|the\s+)?(?:\d[- ]?digit\s+)?(?:otp|one[- ]?time\s+password|cvv|mpin|upi\s+pin|atm\s+pin|verification\s+code|security\s+code|password)\b/i,
    explanation: 'Handing over an OTP, PIN, or CVV immediately authorizes account takeover or unauthorized transfers.',
    skipIfNegated: true,
  },
  {
    id: 'pay-crypto',
    channel: 'crypto',
    label: 'Crypto / USDT / wallet phrase',
    severity: 'danger',
    weight: 24,
    regex: /\b(?:USDT|TRC[- ]?20|ERC[- ]?20|seed\s+phrase|recovery\s+phrase|private\s+key|bitcoin|btc\s+wallet|crypto\s+(?:deposit|transfer|wallet)|double\s+crypto)\b/i,
    explanation: 'Cryptocurrency payments cannot be reversed or charged back once sent.',
  },
  {
    id: 'pay-gift-card',
    channel: 'gift_card',
    label: 'Gift card payment demand',
    severity: 'danger',
    weight: 24,
    regex: /\b(?:apple|itunes|google\s+play|steam|amazon|target|walmart|razer)\s+gift\s+cards?\b/i,
    explanation: 'Gift card codes are untraceable cash equivalents favored by impersonation and extortion rings.',
  },
  {
    id: 'pay-wire-advance',
    channel: 'wire_advance',
    label: 'Advance / refundable fee or safe-account transfer',
    severity: 'warn',
    weight: 20,
    regex: /\b(?:registration\s+fee|security\s+deposit|refundable\s+(?:deposit|fee|amount|token)|clearance\s+fee|customs\s+fee|processing\s+fee|token\s+(?:amount|advance)|gate\s*pass\s+(?:charge|fee)|redelivery\s+fee|safe\s+(?:custody\s+)?account|verification\s+account|recharge\s+wallet|prepaid\s+task|pay\s+(?:₹|rs\.?|\$|£|€)\s*\d[\d,.]*\s*(?:before|now|first|immediately|for))\b/i,
    explanation: 'Upfront fees, deposits before viewing, or transfers to "verification accounts" are hallmarks of advance-fee fraud.',
  },
  {
    id: 'pay-call-redirect',
    channel: 'call_redirect',
    label: 'Channel / callback redirect',
    severity: 'warn',
    weight: 14,
    regex: /\b(?:call\s+(?:our\s+|this\s+|the\s+)?(?:officer|executive|helpline|support|manager|immediately)\s*(?:at|on|now|:)?\s*(?:\+?\d[\d\s-]{6,})?|contact\s+(?:immediately|now)\s*(?:on|at)\s*(?:\+?\d[\d\s-]{6,})?|join\s+(?:our\s+|the\s+)?telegram|message\s+(?:on\s+)?(?:telegram|whatsapp)|skype\s+(?:video\s+)?call|stay\s+on\s+(?:this\s+)?(?:skype|video)\s+call)\b/i,
    explanation: 'Diverts you to an attacker-controlled phone number, Telegram group, or video call instead of official support.',
  },
];

const NEGATION_PREFIX_RE = /\b(?:do\s+not|don'?t|never|avoid|refuse\s+to|will\s+never|does\s+not|doesn'?t|nobody\s+should|no\s+bank\s+(?:ever\s+)?|never\s+ever)\s+(?:asks?\s+for\s+|ever\s+|anyone\s+to\s+|you\s+to\s+)?$/i;

function isNegatedAt(text: string, matchStart: number): boolean {
  const lookback = text.slice(Math.max(0, matchStart - 48), matchStart);
  if (NEGATION_PREFIX_RE.test(lookback)) return true;
  if (/\b(?:bank|we|sbi|hdfc|icici|axis|kotak|official)\s+never\s+asks?\s+for\s+(?:your\s+)?$/i.test(lookback)) {
    return true;
  }
  if (/\bif\s+you\s+did\s+not\s+(?:request|initiate|make|authorize)\s+(?:this\s+|the\s+)?$/i.test(lookback)) {
    return true;
  }
  return false;
}

interface BenignRule {
  label: string;
  regex: RegExp;
  reduction: number;
}

const BENIGN_RULES: BenignRule[] = [
  {
    label: 'Explicitly warns you NOT to share your OTP, PIN, or CVV',
    regex: /\b(?:do\s+not|don'?t|never)\s+share\s+(?:this\s+|your\s+)?(?:otp|one[- ]?time\s+password|pin|mpin|cvv|password|code)(?:\s+with\s+anyone)?\b/i,
    reduction: 18,
  },
  {
    label: 'States the institution never asks for credentials or OTPs',
    regex: /\b(?:never\s+asks?\s+for\s+(?:your\s+)?(?:otp|pin|cvv|password|mpin|card\s+details)|never\s+calls?\s+asking\s+for\s+otp)\b/i,
    reduction: 14,
  },
  {
    label: 'Provides calm "ignore if not requested" guidance',
    regex: /\b(?:ignore\s+(?:this\s+(?:message|sms|email)\s+)?if\s+you\s+did\s+not|if\s+you\s+didn'?t\s+request\s+this,\s+(?:please\s+)?ignore)\b/i,
    reduction: 10,
  },
  {
    label: 'Directs you to the official branch or verified app without pushing a link',
    regex: /\b(?:visit\s+(?:your\s+)?nearest\s+branch|use\s+the\s+official\s+(?:app|website)|log\s*in\s+directly\s+to\s+your\s+app)\b/i,
    reduction: 8,
  },
  {
    label: 'Standard transactional balance/alert wording',
    regex: /\b(?:avl\.?\s*bal|available\s+balance|debited\s+(?:by|for)|credited\s+(?:to|with)|otp\s+for\s+(?:login|transaction|payment)\s+of)\b/i,
    reduction: 8,
  },
  {
    label: 'Routine workplace or personal scheduling tone',
    regex: /\b(?:meeting\s+(?:tomorrow|today|on\s+(?:mon|tue|wed|thu|fri)|at\s+\d)|agenda|quarterly\s+review|shared\s+the\s+slides|let\s+me\s+know\s+if\s+(?:that|this)\s+works|looking\s+forward\s+to|attached\s+(?:notes|slides|deck)|standup|sprint\s+review|project\s+update)\b/i,
    reduction: 12,
  },
  {
    label: 'Recognized bank transactional SMS sender header',
    regex: /^[A-Z]{2}-[A-Z0-9]{4,8}$/,
    reduction: 8,
  },
];

function detectBenignSignals(text: string, sender?: string): { signals: string[]; reduction: number } {
  const signals: string[] = [];
  let reduction = 0;

  for (const rule of BENIGN_RULES) {
    if (rule.label.includes('sender header')) {
      if (sender && rule.regex.test(sender.trim())) {
        signals.push(rule.label);
        reduction += rule.reduction;
      }
      continue;
    }
    if (rule.regex.test(text)) {
      signals.push(rule.label);
      reduction += rule.reduction;
    }
  }
  return { signals, reduction };
}

function resolveOverlappingSpans(candidates: EvidenceSpan[]): EvidenceSpan[] {
  const sorted = [...candidates].sort((a, b) => {
    if (b.severity !== a.severity) return b.severity - a.severity;
    if (b.weight !== a.weight) return b.weight - a.weight;
    const lenDiff = (b.end - b.start) - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: EvidenceSpan[] = [];
  for (const cand of sorted) {
    if (cand.end <= cand.start) continue;
    const overlaps = accepted.some((acc) => cand.start < acc.end && cand.end > acc.start);
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}

interface CategoryRule {
  category: ScamCategory;
  patterns: Array<{ label: string; regex: RegExp; points: number }>;
  bonus?: (ctx: {
    text: string;
    urls: UrlFinding[];
    paymentChannels: Set<PaymentSignal['channel']>;
    tactics: Set<ManipulationTactic>;
  }) => { label: string; points: number }[];
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'digital_arrest',
    patterns: [
      { label: 'Digital arrest / warrant threat', regex: /\b(?:digital\s+arrest|virtual\s+arrest|arrest\s+warrant|non[- ]?bailable\s+warrant)\b/i, points: 35 },
      { label: 'CBI / ED / NCB / Cyber Police', regex: /\b(?:CBI|Enforcement\s+Directorate|\bED\b|NCB|Narcotics|Cyber\s*(?:Crime|Cell|Police)|Supreme\s+Court)\b/i, points: 25 },
      { label: 'Money laundering / criminal case', regex: /\b(?:money\s+laundering|PMLA|terror\s+funding|illegal\s+(?:parcel|transaction))\b/i, points: 22 },
      { label: 'Forced video call / isolation', regex: /\b(?:skype|video\s+call|stay\s+on\s+(?:the\s+line|online|camera)|do\s+not\s+disconnect|tell\s+no\s+one|lock\s+the\s+door)\b/i, points: 24 },
      { label: 'Safe/verification account transfer', regex: /\b(?:safe\s+(?:custody\s+)?account|verification\s+account|rbi\s+(?:audit|escrow|verification))\b/i, points: 26 },
    ],
  },
  {
    category: 'upi_qr_trap',
    patterns: [
      { label: 'QR code to receive money', regex: /\b(?:qr(?:\s+code)?)\b/i, points: 26 },
      { label: 'Receive / refund / cashback pretext', regex: /\b(?:receive|refund|cashback|marketplace|olx|buyer|advance\s+payment|army\s+officer)\b/i, points: 18 },
      { label: 'UPI PIN or collect request', regex: /\b(?:upi\s+pin|enter\s+(?:your\s+)?pin|collect\s+request|approve\s+(?:the\s+)?request|gpay|phonepe|paytm)\b/i, points: 24 },
    ],
    bonus: ({ paymentChannels }) =>
      paymentChannels.has('upi_qr') ? [{ label: 'Active UPI/QR receive trap signal', points: 28 }] : [],
  },
  {
    category: 'utility_disconnect',
    patterns: [
      { label: 'Electricity / power / gas / water bill', regex: /\b(?:electricity|power(?:\s+supply)?|gas\s+bill|water\s+bill|BESCOM|MSEDCL|TATA\s+Power|electricity\s+officer|power\s+office)\b/i, points: 36 },
      { label: 'Disconnection threat tonight', regex: /\b(?:disconnect(?:ed|ion)?|cut\s+off|tonight|9[:.]?30\s*pm|unpaid|previous\s+month\s+bill)\b/i, points: 28 },
      { label: 'Officer callback or APK install', regex: /\b(?:call\s+(?:immediately|officer)|\.apk|update\s+app|electricity\s+update)\b/i, points: 24 },
    ],
    bonus: ({ paymentChannels, text }) => {
      const hasUtility = /\b(?:electricity|power(?:\s+supply)?|gas\s+bill|water\s+bill|BESCOM|MSEDCL|TATA\s+Power)\b/i.test(text);
      if (hasUtility && (paymentChannels.has('remote_access') || paymentChannels.has('apk_sideload'))) {
        return [{ label: 'Utility disconnection + APK/remote-access payload', points: 30 }];
      }
      return [];
    },
  },
  {
    category: 'bank_kyc_phishing',
    patterns: [
      { label: 'KYC / PAN / account verification', regex: /\b(?:kyc|pan\s+(?:card\s+)?(?:update|link|verify)|re[- ]?kyc|account\s+(?:verification|update))\b/i, points: 30 },
      { label: 'Account suspension/block threat', regex: /\b(?:account|card|netbanking|yono|wallet)\s+(?:will\s+be|has\s+been|is)\s+(?:blocked|suspended|deactivated|frozen|locked|closed)\b/i, points: 26 },
      { label: 'Bank brand mentioned', regex: /\b(?:SBI|State\s+Bank|HDFC|ICICI|Axis\s+Bank|Kotak|Paytm|PayPal|bank\s+account)\b/i, points: 16 },
    ],
    bonus: ({ urls }) => {
      const hits: { label: string; points: number }[] = [];
      if (urls.some((u) => u.impersonatedBrand)) hits.push({ label: 'Brand-impersonating URL detected', points: 28 });
      else if (urls.some((u) => u.riskScore >= 40)) hits.push({ label: 'Suspicious phishing link detected', points: 18 });
      return hits;
    },
  },
  {
    category: 'job_internship_scam',
    patterns: [
      { label: 'Part-time / WFH / internship lure', regex: /\b(?:part[- ]?time|work\s+from\s+home|wfh|internship|online\s+job|hiring|selected\s+for)\b/i, points: 22 },
      { label: 'Task / YouTube-like / review bait', regex: /\b(?:like\s+(?:youtube|instagram|google)|youtube\s+videos?|simple\s+tasks?|rating\s+tasks?|prepaid\s+task|daily\s+tasks?|google\s+maps?\s+review)\b/i, points: 30 },
      { label: 'Telegram / daily income promise', regex: /\b(?:telegram|daily\s+(?:income|salary|earning)|per\s+day|earn\s+(?:₹|rs\.?|\$))\b/i, points: 24 },
      { label: 'Deposit / registration fee demand', regex: /\b(?:registration\s+fee|security\s+deposit|prepaid|recharge|top[- ]?up|commission|vip\s+task)\b/i, points: 22 },
    ],
  },
  {
    category: 'courier_customs',
    patterns: [
      { label: 'Courier / parcel entity', regex: /\b(?:FedEx|DHL|BlueDart|UPS|USPS|India\s+Post|courier|parcel|shipment|consignment)\b/i, points: 24 },
      { label: 'Customs / seized / contraband', regex: /\b(?:customs|seized|narcotics|drugs?|MDMA|illegal\s+items?|fake\s+passports?|detained|held\s+at\s+customs)\b/i, points: 34 },
      { label: 'Clearance fee / police transfer', regex: /\b(?:clearance\s+fee|customs\s+duty|connect(?:ing)?\s+you\s+to\s+(?:police|cyber|cbi|narcotics)|press\s+\d)\b/i, points: 22 },
    ],
  },
  {
    category: 'remote_access_takeover',
    patterns: [
      { label: 'Remote desktop app named', regex: /\b(?:AnyDesk|TeamViewer|QuickSupport|RustDesk|AeroAdmin|Supremo|Splashtop|Zoho\s+Assist)\b/i, points: 42 },
      { label: 'APK sideload or Play Protect bypass', regex: /\b(?:\.apk\b|play\s+protect|unknown\s+sources|install\s+(?:this|the)\s+app)\b/i, points: 36 },
      { label: 'Screen sharing / support code', regex: /\b(?:screen\s*shar(?:e|ing)|9[- ]?digit\s+(?:code|address)|remote\s+access)\b/i, points: 24 },
    ],
    bonus: ({ paymentChannels }) => {
      const hits: { label: string; points: number }[] = [];
      if (paymentChannels.has('remote_access')) hits.push({ label: 'Active remote-access signal', points: 20 });
      if (paymentChannels.has('apk_sideload')) hits.push({ label: 'Active APK sideload signal', points: 20 });
      return hits;
    },
  },
  {
    category: 'investment_crypto',
    patterns: [
      { label: 'Crypto / USDT / trading group', regex: /\b(?:crypto|usdt|trc[- ]?20|bitcoin|btc|binance|coinbase|trading\s+signal|vip\s+trading|forex|stock\s+tip)\b/i, points: 30 },
      { label: 'Guaranteed / doubled returns', regex: /\b(?:guaranteed\s+returns?|double\s+your\s+(?:money|crypto)|fixed\s+(?:daily\s+)?profit|risk[- ]?free|100%\s+profit|(?:2x|3x|5x|10x))\b/i, points: 32 },
      { label: 'Wallet / withdrawal lock', regex: /\b(?:seed\s+phrase|recovery\s+phrase|unlock\s+withdrawal|mining\s+task|pay\s+tax\s+to\s+withdraw)\b/i, points: 24 },
    ],
  },
  {
    category: 'rental_advance',
    patterns: [
      { label: 'Rental / flat / landlord context', regex: /\b(?:flat|apartment|2bhk|3bhk|1bhk|bhk|rent(?:al)?|landlord|owner|tenant|property|pg|room|lease)\b/i, points: 26 },
      { label: 'Overseas / army / couriered keys story', regex: /\b(?:abroad|overseas|army\s+officer|posted\s+(?:outside|abroad)|keys?\s+(?:by|via)\s+courier|unable\s+to\s+show\s+in\s+person)\b/i, points: 30 },
      { label: 'Token / gate pass / deposit before visit', regex: /\b(?:token\s+(?:amount|deposit|money|advance)|gate\s*pass|visiting\s+(?:charge|card|fee)|before\s+(?:visit|viewing|inspection)|refundable\s+(?:token|deposit))\b/i, points: 36 },
    ],
  },
  {
    category: 'impersonation_emergency',
    patterns: [
      { label: 'Family member / boss addressing', regex: /\b(?:mom|mum|dad|papa|maa|son|daughter|bhai|didi|ceo|boss)\b/i, points: 20 },
      { label: 'New number / broken phone pretext', regex: /\b(?:new\s+number|phone\s+(?:is\s+)?(?:broken|lost|stolen|damaged)|friend'?s\s+phone|can'?t\s+talk\s+right\s+now)\b/i, points: 30 },
      { label: 'Emergency / hospital / bail crisis', regex: /\b(?:hospital|icu|accident|surgery|emergency|arrested|bail|crying|scared|voice|wire\s+now|send\s+(?:money|₹|rs\.?|\$)\s+(?:fast|now|urgently))\b/i, points: 32 },
    ],
  },
  {
    category: 'delivery_phishing',
    patterns: [
      { label: 'Package / delivery status', regex: /\b(?:package|delivery|parcel|shipment|redelivery|address\s+incomplete|unable\s+to\s+deliver)\b/i, points: 28 },
      { label: 'Redelivery fee or tracking link', regex: /\b(?:redelivery\s+fee|reschedule\s+delivery|update\s+(?:your\s+)?address|confirm\s+address|tracking\s+link)\b/i, points: 28 },
    ],
    bonus: ({ urls, text }) => {
      if (urls.some((u) => u.riskScore >= 35) && !/\b(?:customs|narcotics|drugs|cbi|seized)\b/i.test(text)) {
        return [{ label: 'Suspicious delivery tracking URL', points: 24 }];
      }
      return [];
    },
  },
  {
    category: 'account_takeover',
    patterns: [
      { label: 'OTP / verification code target', regex: /\b(?:otp|one[- ]?time\s+password|verification\s+code|security\s+code|6[- ]?digit\s+code)\b/i, points: 24 },
      { label: 'Suspicious login / takeover framing', regex: /\b(?:suspicious\s+login|unauthorized\s+access|reset\s+your\s+password|verify\s+it'?s\s+you|account\s+takeover)\b/i, points: 22 },
    ],
    bonus: ({ paymentChannels }) =>
      paymentChannels.has('otp_pin') ? [{ label: 'Active request to share OTP/code', points: 42 }] : [],
  },
];

function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 83) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 45) return 'elevated';
  if (score >= 25) return 'guarded';
  return 'low';
}

function buildVerdict(
  riskLevel: RiskLevel,
  primaryCategory: ScamCategory,
  tactics: TacticBreakdown[],
  paymentSignals: PaymentSignal[],
  urls: UrlFinding[],
  benignSignals: string[],
): { verdictTitle: string; verdictSummary: string } {
  const catLabel = CATEGORY_LABELS[primaryCategory];
  const topTactics = [...tactics]
    .sort((a, b) => b.totalWeight - a.totalWeight)
    .slice(0, 3)
    .map((t) => TACTIC_META[t.tactic].shortLabel.toLowerCase());
  const dangerUrl = urls.find((u) => u.riskLevel === 'high' || u.riskLevel === 'critical');

  if (riskLevel === 'critical') {
    const trap = paymentSignals.find((p) => p.severity === 'danger')?.label.toLowerCase();
    return {
      verdictTitle: `Critical Risk — Likely ${catLabel}`,
      verdictSummary: `Multiple acute manipulation markers converged (${topTactics.join(', ')})${trap ? ` paired with a dangerous action request (${trap})` : ''}${dangerUrl ? ` and a high-risk URL (${dangerUrl.host})` : ''}. Do not comply, pay, click, or stay on the call.`,
    };
  }
  if (riskLevel === 'high') {
    return {
      verdictTitle: `High Risk — Probable ${catLabel}`,
      verdictSummary: `Strong forensic indicators match known ${catLabel.toLowerCase()} playbooks (${topTactics.join(', ') || 'suspicious links/requests'}). Pause and independently verify through an official app or trusted number before responding.`,
    };
  }
  if (riskLevel === 'elevated') {
    return {
      verdictTitle: `Elevated Risk — Verify Before Acting`,
      verdictSummary: `This message exhibits notable pressure or scam-adjacent patterns${topTactics.length ? ` (${topTactics.join(', ')})` : ''} consistent with ${catLabel.toLowerCase()}. Treat unverified requests for money, links, or personal data with skepticism.`,
    };
  }
  if (riskLevel === 'guarded') {
    return {
      verdictTitle: 'Guarded — Mild Ambiguity Detected',
      verdictSummary: `A few cues warrant a quick double-check, though the message lacks severe coercion or active payment traps. Confirm the sender directly if anything feels unexpected.`,
    };
  }
  return {
    verdictTitle: 'Low Risk — No Active Scam Signature',
    verdictSummary: benignSignals.length > 0
      ? `Appears consistent with legitimate communication (${benignSignals[0].toLowerCase()}). As always, stay cautious with unsolicited links or credential requests.`
      : 'No coercive tactics, suspicious links, or high-risk payment/remote-access traps were detected. Still verify independently if money or personal data is ever requested.',
  };
}

export function analyzeManipulation(
  text: string,
  urls: UrlFinding[],
  sender?: string,
): {
  spans: EvidenceSpan[];
  tactics: TacticBreakdown[];
  paymentSignals: PaymentSignal[];
  categories: CategoryScore[];
  primaryCategory: ScamCategory;
  benignSignals: string[];
  rawRiskScore: number;
  riskLevel: RiskLevel;
  verdictTitle: string;
  verdictSummary: string;
} {
  // 1. Gather evidence spans from all tactic rules
  const rawSpans: EvidenceSpan[] = [];
  let spanIdx = 0;

  for (const rule of SPAN_RULES) {
    rule.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.regex.exec(text)) !== null) {
      const matchText = m[0];
      if (!matchText) break;
      if (rule.skipIfNegated && isNegatedAt(text, m.index)) {
        continue;
      }
      // Also avoid flagging legitimate "do not share your OTP" phrasing under any rule
      rawSpans.push({
        id: `span-${++spanIdx}`,
        start: m.index,
        end: m.index + matchText.length,
        text: text.slice(m.index, m.index + matchText.length),
        tactic: rule.tactic,
        severity: rule.severity,
        ruleId: rule.id,
        explanation: rule.explanation,
        weight: rule.weight,
      });
    }
  }

  const spans = resolveOverlappingSpans(rawSpans);

  // 2. Payment / action trap signals
  const paymentSignals: PaymentSignal[] = [];
  const seenPaymentChannels = new Set<PaymentSignal['channel']>();

  for (const pr of PAYMENT_RULES) {
    const match = pr.regex.exec(text);
    if (!match) continue;
    if (pr.skipIfNegated && isNegatedAt(text, match.index)) continue;
    // Double-check otp_pin isn't firing inside a benign advisory sentence
    if (pr.channel === 'otp_pin') {
      const ctxBefore = text.slice(Math.max(0, match.index - 24), match.index);
      if (/\b(?:not|never|don'?t)\s+$/i.test(ctxBefore)) continue;
    }
    if (!seenPaymentChannels.has(pr.channel)) {
      seenPaymentChannels.add(pr.channel);
      paymentSignals.push({
        id: pr.id,
        label: pr.label,
        channel: pr.channel,
        severity: pr.severity,
        explanation: pr.explanation,
        weight: pr.weight,
        matchedText: match[0],
      });
    }
  }

  // If URL analysis caught a direct APK download, surface apk_sideload signal
  if (!seenPaymentChannels.has('apk_sideload')) {
    const apkUrl = urls.find((u) => u.flags.some((f) => f.code === 'APK_DOWNLOAD'));
    if (apkUrl) {
      seenPaymentChannels.add('apk_sideload');
      paymentSignals.push({
        id: 'pay-apk-url',
        label: 'Direct APK / executable download link',
        channel: 'apk_sideload',
        severity: 'danger',
        explanation: `URL ${apkUrl.raw} links directly to an installable package.`,
        weight: 28,
        matchedText: apkUrl.raw,
      });
    }
  }

  // 3. Tactic breakdown
  const tacticMap = new Map<ManipulationTactic, TacticBreakdown>();
  for (const span of spans) {
    const existing = tacticMap.get(span.tactic);
    if (existing) {
      existing.count += 1;
      existing.totalWeight += span.weight;
      if (span.severity > existing.maxSeverity) {
        existing.maxSeverity = span.severity;
      }
    } else {
      tacticMap.set(span.tactic, {
        tactic: span.tactic,
        count: 1,
        totalWeight: span.weight,
        maxSeverity: span.severity,
      });
    }
  }
  const tactics = Array.from(tacticMap.values()).sort((a, b) => b.totalWeight - a.totalWeight);
  const activeTacticIds = new Set<ManipulationTactic>(tactics.map((t) => t.tactic));

  // 4. Benign signal detection
  const { signals: benignSignals, reduction: benignReduction } = detectBenignSignals(text, sender);

  // 5. Category scoring across all 14 categories
  const categoryRawScores: Array<{ category: ScamCategory; score: number; matchedSignals: string[] }> = [];

  for (const catRule of CATEGORY_RULES) {
    let score = 0;
    const matchedSignals: string[] = [];

    for (const pat of catRule.patterns) {
      const m = pat.regex.exec(text);
      if (m) {
        // Avoid classifying legitimate bank OTP advisories as account_takeover
        if (catRule.category === 'account_takeover' && pat.label.includes('OTP') && benignSignals.some((s) => s.includes('NOT to share'))) {
          continue;
        }
        score += pat.points;
        matchedSignals.push(pat.label);
      }
    }

    if (catRule.bonus) {
      const bonuses = catRule.bonus({
        text,
        urls,
        paymentChannels: seenPaymentChannels,
        tactics: activeTacticIds,
      });
      for (const b of bonuses) {
        score += b.points;
        matchedSignals.push(b.label);
      }
    }

    if (score > 0) {
      categoryRawScores.push({
        category: catRule.category,
        score,
        matchedSignals,
      });
    }
  }

  categoryRawScores.sort((a, b) => b.score - a.score);

  // 6. Compute calibrated forensic risk score (0-100)
  // Diminishing returns within each tactic so one noisy sentence doesn't saturate alone
  let tacticScore = 0;
  for (const t of tactics) {
    const tacticSpans = spans
      .filter((s) => s.tactic === t.tactic)
      .sort((a, b) => b.weight - a.weight);
    let contrib = 0;
    tacticSpans.forEach((s, idx) => {
      contrib += s.weight * Math.pow(0.55, idx);
    });
    tacticScore += Math.min(26, contrib);
  }
  tacticScore = Math.min(58, tacticScore);

  // Multi-tactic synergy bonus for classic fraud triads
  let synergy = 0;
  if (activeTacticIds.has('authority') && activeTacticIds.has('fear') && activeTacticIds.has('secrecy')) synergy += 20;
  else if (activeTacticIds.has('authority') && activeTacticIds.has('fear')) synergy += 10;
  if (activeTacticIds.has('urgency') && activeTacticIds.has('fear')) synergy += 8;
  if (activeTacticIds.has('greed') && activeTacticIds.has('advance_fee')) synergy += 14;
  if (activeTacticIds.has('emotional') && activeTacticIds.has('urgency')) synergy += 12;
  if (activeTacticIds.has('secrecy') && (seenPaymentChannels.has('wire_advance') || seenPaymentChannels.has('call_redirect'))) synergy += 10;
  if (activeTacticIds.has('advance_fee') && activeTacticIds.has('emotional')) synergy += 10;

  // URL risk contribution
  const maxUrlScore = urls.reduce((max, u) => Math.max(max, u.riskScore), 0);
  const urlContribution = maxUrlScore >= 30 ? Math.min(34, maxUrlScore * 0.42) : maxUrlScore * 0.12;

  // Payment/trap signal contribution (with gentle cap)
  const paymentSum = paymentSignals.reduce((acc, p) => acc + p.weight, 0);
  const paymentContribution = Math.min(34, paymentSum * 0.85);

  // Category specificity boost when multiple distinct cues align for a known scam script
  const topCatScore = categoryRawScores[0]?.score ?? 0;
  const categoryBoost = topCatScore >= 70 ? 12 : topCatScore >= 50 ? 7 : 0;

  // Sender anomaly check (e.g., unknown numeric/intl sender claiming bank/gov authority)
  let senderBoost = 0;
  if (sender && activeTacticIds.has('authority')) {
    const trimmedSender = sender.trim();
    const isPersonalPhone = /^\+?\d[\d\s-]{8,}$/.test(trimmedSender);
    const isFreeMail = /@(?:gmail|yahoo|hotmail|outlook|proton|yandex|mail)\./i.test(trimmedSender);
    if (isPersonalPhone || isFreeMail) {
      senderBoost = 8;
    }
  }

  let rawScore = tacticScore + synergy + urlContribution + paymentContribution + categoryBoost + senderBoost;

  // Apply benign dampening strongly when there are no severe links/traps/coercion
  const hasHighRiskUrl = urls.some((u) => u.riskScore >= 45);
  const hasDangerPayment = paymentSignals.some((p) => p.severity === 'danger');
  const hasSecrecyOrCoercion = activeTacticIds.has('secrecy') || spans.some((s) => s.ruleId === 'fear-digital-arrest' || s.ruleId === 'fear-contraband');

  if (benignReduction > 0) {
    if (!hasHighRiskUrl && !hasDangerPayment && !hasSecrecyOrCoercion) {
      rawScore -= benignReduction * 1.15;
      // Extra ceiling guard when a message explicitly advises NOT to share OTP and carries no dangerous link/trap
      if (benignSignals.some((s) => s.includes('NOT to share')) && !seenPaymentChannels.has('call_redirect')) {
        rawScore = Math.min(rawScore, 16);
      }
      if (benignSignals.some((s) => s.includes('workplace')) && paymentSignals.length === 0 && !hasHighRiskUrl) {
        rawScore = Math.min(rawScore, 12);
      }
    } else {
      // Even scammers sometimes append "Don't share OTP"; damp only lightly when active danger exists
      rawScore -= Math.min(8, benignReduction * 0.25);
    }
  }

  const rawRiskScore = Math.max(0, Math.min(100, Math.round(rawScore)));
  const riskLevel = scoreToRiskLevel(rawRiskScore);

  // Pick primary category & build CategoryScore[]
  const categories: CategoryScore[] = categoryRawScores.slice(0, 5).map((item) => ({
    category: item.category,
    label: CATEGORY_LABELS[item.category],
    confidence: Number(Math.min(0.98, item.score / 100).toFixed(2)),
    matchedSignals: item.matchedSignals,
  }));

  let primaryCategory: ScamCategory;
  if (rawRiskScore < 25 || (categories.length === 0 && rawRiskScore < 35)) {
    primaryCategory = 'likely_benign';
    const benignConf = Number(Math.max(0.55, (100 - rawRiskScore) / 100).toFixed(2));
    const benignEntry: CategoryScore = {
      category: 'likely_benign',
      label: CATEGORY_LABELS.likely_benign,
      confidence: benignConf,
      matchedSignals: benignSignals.length > 0 ? benignSignals : ['No active scam signals detected'],
    };
    if (categories.length === 0) {
      categories.push(benignEntry);
    } else {
      categories.unshift(benignEntry);
    }
  } else if (categories.length === 0 || categories[0].confidence < 0.28) {
    primaryCategory = 'general_social_engineering';
    categories.unshift({
      category: 'general_social_engineering',
      label: CATEGORY_LABELS.general_social_engineering,
      confidence: Number(Math.min(0.85, rawRiskScore / 100).toFixed(2)),
      matchedSignals: tactics.slice(0, 3).map((t) => TACTIC_META[t.tactic].label),
    });
  } else {
    primaryCategory = categories[0].category;
  }

  const { verdictTitle, verdictSummary } = buildVerdict(
    riskLevel,
    primaryCategory,
    tactics,
    paymentSignals,
    urls,
    benignSignals,
  );

  return {
    spans,
    tactics,
    paymentSignals,
    categories,
    primaryCategory,
    benignSignals,
    rawRiskScore,
    riskLevel,
    verdictTitle,
    verdictSummary,
  };
}
