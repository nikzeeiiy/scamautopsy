import { useEffect, useState } from 'react';
import { analyzeMessage, DEFAULT_AI_CONFIG, SAMPLE_CASES } from './engine/index.ts';
import type {
  AiConfig,
  AnalysisOptions,
  ForensicReport,
  Jurisdiction,
  SampleCase,
} from './engine/types.ts';
import { Header } from './components/Header.tsx';
import type { AppView } from './components/Header.tsx';
import { AnalyzerView } from './components/AnalyzerView.tsx';
import { ScamDojo } from './components/ScamDojo.tsx';
import { ComplaintDrawer } from './components/ComplaintDrawer.tsx';
import { WarningCardModal } from './components/WarningCardModal.tsx';
import { PrivacyAiModal } from './components/PrivacyAiModal.tsx';

const AI_CONFIG_KEY = 'scamautopsy.ai.config.v1';

function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_AI_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    return {
      provider: parsed.provider ?? DEFAULT_AI_CONFIG.provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : DEFAULT_AI_CONFIG.apiKey,
      model: typeof parsed.model === 'string' ? parsed.model : DEFAULT_AI_CONFIG.model,
      ollamaUrl:
        typeof parsed.ollamaUrl === 'string' ? parsed.ollamaUrl : DEFAULT_AI_CONFIG.ollamaUrl,
    };
  } catch {
    return { ...DEFAULT_AI_CONFIG };
  }
}

function getInitialSample(): SampleCase | null {
  return (
    SAMPLE_CASES.find((s) => s.id === 'digital-arrest') ??
    SAMPLE_CASES.find((s) => s.expectedCategory === 'digital_arrest') ??
    SAMPLE_CASES[0] ??
    null
  );
}

export function App() {
  const initialSample = getInitialSample();

  const [activeView, setActiveView] = useState<AppView>('lab');
  const [message, setMessage] = useState<string>(initialSample?.message ?? '');
  const [sender, setSender] = useState<string>(initialSample?.sender ?? '');
  const [channel, setChannel] = useState<NonNullable<AnalysisOptions['channel']>>(
    initialSample?.channel ?? 'whatsapp',
  );
  const [jurisdiction, setJurisdiction] = useState<Jurisdiction>(
    initialSample?.jurisdiction ?? 'IN',
  );
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(
    initialSample?.id ?? null,
  );
  const [report, setReport] = useState<ForensicReport | null>(() => {
    if (!initialSample) return null;
    return analyzeMessage(initialSample.message, {
      sender: initialSample.sender,
      channel: initialSample.channel,
      jurisdiction: initialSample.jurisdiction,
    });
  });

  const [aiConfig, setAiConfig] = useState<AiConfig>(() => loadAiConfig());
  const [showComplaint, setShowComplaint] = useState(false);
  const [showWarningCard, setShowWarningCard] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  // Cmd/Ctrl+Enter shortcut to run analysis in Autopsy Lab
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && activeView === 'lab') {
        if (message.trim()) {
          e.preventDefault();
          const next = analyzeMessage(message, {
            sender: sender.trim() || undefined,
            channel,
            jurisdiction,
          });
          setReport(next);
        }
      }
      if (e.key === 'Escape') {
        setShowComplaint(false);
        setShowWarningCard(false);
        setShowAiModal(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, message, sender, channel, jurisdiction]);

  function handleSaveAiConfig(next: AiConfig) {
    setAiConfig(next);
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleSelectSample(sample: SampleCase) {
    setSelectedSampleId(sample.id);
    setMessage(sample.message);
    setSender(sample.sender);
    setChannel(sample.channel);
    setJurisdiction(sample.jurisdiction);
    setReport(
      analyzeMessage(sample.message, {
        sender: sample.sender,
        channel: sample.channel,
        jurisdiction: sample.jurisdiction,
      }),
    );
    setActiveView('lab');
  }

  function handleRunAnalysis() {
    if (!message.trim()) return;
    const next = analyzeMessage(message, {
      sender: sender.trim() || undefined,
      channel,
      jurisdiction,
    });
    setReport(next);
  }

  function handleClearAll() {
    setSelectedSampleId(null);
    setMessage('');
    setSender('');
    setReport(null);
  }

  return (
    <div className="shell">
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenAiModal={() => setShowAiModal(true)}
        aiConfig={aiConfig}
      />

      <main className="page" id="main-content">
        {activeView === 'lab' ? (
          <AnalyzerView
            message={message}
            sender={sender}
            channel={channel}
            jurisdiction={jurisdiction}
            selectedSampleId={selectedSampleId}
            report={report}
            aiConfig={aiConfig}
            onChangeMessage={(val) => {
              setSelectedSampleId(null);
              setMessage(val);
            }}
            onChangeSender={setSender}
            onChangeChannel={setChannel}
            onChangeJurisdiction={setJurisdiction}
            onSelectSample={handleSelectSample}
            onClearAll={handleClearAll}
            onRunAnalysis={handleRunAnalysis}
            onOpenComplaint={() => setShowComplaint(true)}
            onOpenWarningCard={() => setShowWarningCard(true)}
            onOpenAiModal={() => setShowAiModal(true)}
          />
        ) : (
          <ScamDojo onOpenInLab={handleSelectSample} />
        )}
      </main>

      <footer className="site-footer" id="site-footer">
        <div className="footer-inner">
          <span>Runs locally in your browser. Nothing is uploaded.</span>
          <span>Automated pattern check. Confirm with your bank or police before acting.</span>
        </div>
      </footer>

      {showComplaint && report && (
        <ComplaintDrawer report={report} onClose={() => setShowComplaint(false)} />
      )}

      {showWarningCard && report && (
        <WarningCardModal report={report} onClose={() => setShowWarningCard(false)} />
      )}

      {showAiModal && (
        <PrivacyAiModal
          config={aiConfig}
          onSave={handleSaveAiConfig}
          onClose={() => setShowAiModal(false)}
        />
      )}
    </div>
  );
}

export default App;
