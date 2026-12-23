import { readFileSync } from 'node:fs';
import {
  analyzeMessage,
  SAMPLE_CASES,
  TACTIC_META,
  type AnalysisOptions,
  type ForensicReport,
  type Jurisdiction,
  type RiskLevel,
} from '../src/engine/index.ts';

interface CliArgs {
  text: string;
  file?: string;
  sample?: string;
  jurisdiction: Jurisdiction;
  sender?: string;
  channel?: AnalysisOptions['channel'];
  json: boolean;
  noColor: boolean;
  help: boolean;
}

const VALID_JURISDICTIONS = new Set<Jurisdiction>(['IN', 'US', 'UK', 'EU', 'GLOBAL']);
const VALID_CHANNELS = new Set<NonNullable<AnalysisOptions['channel']>>([
  'sms', 'whatsapp', 'email', 'call_script', 'social', 'web',
]);

function printHelp(): void {
  const sampleIds = SAMPLE_CASES.map((s) => s.id).join(', ');
  console.log(`ScamAutopsy CLI — Local-first forensic message analyzer

Usage:
  npm run scan -- "Suspicious message text..."
  npm run scan -- --file path/to/message.txt [--jurisdiction IN] [--json]
  npm run scan -- --sample <sample-id> [--json]

Options:
  --file, -f <path>          Read message text from a file
  --sample, -s <id>          Analyze a built-in sample case
  --jurisdiction, -j <code>  IN | US | UK | EU | GLOBAL (default: IN)
  --sender <sender>          Optional sender header, phone, or email
  --channel <ch>             sms | whatsapp | email | call_script | social | web
  --json                     Output raw ForensicReport JSON
  --no-color                 Disable ANSI colors (also respects NO_COLOR)
  --help, -h                 Show this help message

Built-in samples:
  ${sampleIds}
`);
}

function parseArgs(argv: string[]): CliArgs {
  const parsed: CliArgs = {
    text: '',
    jurisdiction: 'IN',
    json: false,
    noColor: Boolean(process.env.NO_COLOR),
    help: false,
  };
  const positional: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      parsed.help = true;
    } else if (arg === '--json') {
      parsed.json = true;
    } else if (arg === '--no-color') {
      parsed.noColor = true;
    } else if ((arg === '--file' || arg === '-f') && i + 1 < argv.length) {
      parsed.file = argv[++i];
    } else if ((arg === '--sample' || arg === '-s') && i + 1 < argv.length) {
      parsed.sample = argv[++i];
    } else if ((arg === '--jurisdiction' || arg === '-j') && i + 1 < argv.length) {
      const val = argv[++i].toUpperCase() as Jurisdiction;
      if (!VALID_JURISDICTIONS.has(val)) {
        throw new Error(`Invalid jurisdiction "${val}". Expected one of: IN, US, UK, EU, GLOBAL.`);
      }
      parsed.jurisdiction = val;
    } else if (arg === '--sender' && i + 1 < argv.length) {
      parsed.sender = argv[++i];
    } else if (arg === '--channel' && i + 1 < argv.length) {
      const val = argv[++i].toLowerCase() as NonNullable<AnalysisOptions['channel']>;
      if (!VALID_CHANNELS.has(val)) {
        throw new Error(`Invalid channel "${val}". Expected one of: sms, whatsapp, email, call_script, social, web.`);
      }
      parsed.channel = val;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  parsed.text = positional.join(' ');
  return parsed;
}

function makeStyler(noColor: boolean) {
  const wrap = (code: string, s: string): string => (noColor ? s : `\x1b[${code}m${s}\x1b[0m`);
  return {
    bold: (s: string) => wrap('1', s),
    dim: (s: string) => wrap('2', s),
    red: (s: string) => wrap('31', s),
    green: (s: string) => wrap('32', s),
    yellow: (s: string) => wrap('33', s),
    blue: (s: string) => wrap('34', s),
    magenta: (s: string) => wrap('35', s),
    cyan: (s: string) => wrap('36', s),
    bgRed: (s: string) => wrap('41;37;1', s),
    bgYellow: (s: string) => wrap('43;30;1', s),
    bgGreen: (s: string) => wrap('42;30;1', s),
  };
}

function formatRiskBadge(level: RiskLevel, score: number, c: ReturnType<typeof makeStyler>): string {
  const label = ` ${level.toUpperCase()} (${score}/100) `;
  if (level === 'critical' || level === 'high') return c.bgRed(label);
  if (level === 'elevated' || level === 'guarded') return c.bgYellow(label);
  return c.bgGreen(label);
}

function renderReport(report: ForensicReport, c: ReturnType<typeof makeStyler>): void {
  console.log('');
  console.log(`${c.bold('SCAMAUTOPSY FORENSIC REPORT')}  ${c.dim(report.id)}`);
  console.log(c.dim('─'.repeat(62)));
  console.log(`Verdict:  ${formatRiskBadge(report.riskLevel, report.riskScore, c)}  ${c.bold(report.verdictTitle)}`);
  console.log(`Category: ${c.cyan(report.primaryCategoryLabel)}  ${c.dim(`| Jurisdiction: ${report.jurisdiction} | ${report.meta.processingMs}ms`)}`);
  console.log(`Summary:  ${report.verdictSummary}`);

  if (report.tactics.length > 0) {
    console.log('');
    console.log(c.bold('Manipulation Tactics Detected'));
    for (const t of report.tactics) {
      const meta = TACTIC_META[t.tactic];
      console.log(`  • ${c.yellow(meta.label)} — ${t.count} hit(s), weight ${t.totalWeight}, max severity ${t.maxSeverity}/3`);
    }
  }

  if (report.paymentSignals.length > 0) {
    console.log('');
    console.log(c.bold('Payment / Technical Traps'));
    for (const p of report.paymentSignals) {
      const tag = p.severity === 'danger' ? c.red('[DANGER]') : c.yellow('[WARN]');
      console.log(`  ${tag} ${p.label} ${c.dim(`("${p.matchedText}")`)}`);
    }
  }

  if (report.urls.length > 0) {
    console.log('');
    console.log(c.bold('URL Forensics'));
    for (const u of report.urls) {
      const colorScore = u.riskScore >= 65 ? c.red : u.riskScore >= 30 ? c.yellow : c.green;
      console.log(`  • ${u.raw}  ${colorScore(`[${u.riskScore}/100 ${u.riskLevel}]`)}  ${c.dim(`entropy=${u.entropy.toFixed(2)}`)}`);
      if (u.impersonatedBrand) {
        console.log(`    ${c.red('↳ Spoofs:')} ${u.impersonatedBrand.brand} (${u.impersonatedBrand.officialDomain}) via ${u.impersonatedBrand.reason}`);
      }
      if (u.homoglyphs.length > 0) {
        const list = u.homoglyphs.map((h) => `${h.char}(${h.codePoint}→${h.looksLike})`).join(', ');
        console.log(`    ${c.red('↳ Homoglyphs:')} ${list}`);
      }
      for (const f of u.flags) {
        if (f.severity !== 'info') {
          console.log(`    ${c.dim(`- ${f.label}: ${f.detail}`)}`);
        }
      }
    }
  }

  if (report.benignSignals.length > 0) {
    console.log('');
    console.log(c.bold('Benign Dampening Signals'));
    for (const b of report.benignSignals) {
      console.log(`  ${c.green('✓')} ${b}`);
    }
  }

  if (report.redaction.items.length > 0) {
    console.log('');
    const countSummary = Object.entries(report.redaction.counts)
      .map(([k, v]) => `${k}:${v}`)
      .join(', ');
    console.log(`${c.bold('PII Redacted:')} ${c.dim(countSummary)}`);
  }

  console.log('');
  console.log(c.bold('Verification Playbook'));
  console.log(`  ${c.cyan(report.playbook.headline)}`);
  for (const action of report.playbook.immediateActions.slice(0, 4)) {
    console.log(`  → ${action}`);
  }
  console.log('');
  console.log(c.bold('Official Reporting Channels'));
  for (const ch of report.playbook.officialChannels) {
    console.log(`  • ${ch.name}: ${ch.contact}${ch.url ? c.dim(` (${ch.url})`) : ''}`);
  }
  console.log('');
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  let inputText = args.text;
  let sender = args.sender;
  let channel = args.channel;
  let jurisdiction = args.jurisdiction;

  if (args.sample) {
    const found = SAMPLE_CASES.find((s) => s.id === args.sample);
    if (!found) {
      const ids = SAMPLE_CASES.map((s) => s.id).join(', ');
      throw new Error(`Unknown sample "${args.sample}". Available samples: ${ids}`);
    }
    inputText = found.message;
    sender = sender ?? found.sender;
    channel = channel ?? found.channel;
    if (!process.argv.includes('--jurisdiction') && !process.argv.includes('-j')) {
      jurisdiction = found.jurisdiction;
    }
  } else if (args.file) {
    inputText = readFileSync(args.file, 'utf8');
  }

  if (!inputText.trim()) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  const report = analyzeMessage(inputText, {
    jurisdiction,
    ...(sender ? { sender } : {}),
    ...(channel ? { channel } : {}),
  });

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  renderReport(report, makeStyler(args.noColor));
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
