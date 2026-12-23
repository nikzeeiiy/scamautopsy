import { useMemo, useState } from 'react';
import { analyzeMessage, SAMPLE_CASES } from '../engine/index.ts';
import type { SampleCase } from '../engine/types.ts';
import { HighlightedTranscript } from './HighlightedTranscript.tsx';

interface ScamDojoProps {
  onOpenInLab: (sample: SampleCase) => void;
}

interface DojoStats {
  answered: number;
  correct: number;
  streak: number;
  bestStreak: number;
  history: Record<string, 'right' | 'wrong'>;
}

const STATS_KEY = 'scamautopsy.dojo.stats.v1';

const EMPTY_STATS: DojoStats = {
  answered: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  history: {},
};

function loadStats(): DojoStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...EMPTY_STATS };
    const parsed = JSON.parse(raw) as Partial<DojoStats>;
    return {
      answered: typeof parsed.answered === 'number' ? parsed.answered : 0,
      correct: typeof parsed.correct === 'number' ? parsed.correct : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      history: parsed.history && typeof parsed.history === 'object' ? parsed.history : {},
    };
  } catch {
    return { ...EMPTY_STATS };
  }
}

export function ScamDojo({ onOpenInLab }: ScamDojoProps) {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState<'scam' | 'safe' | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [redactMode, setRedactMode] = useState(false);
  const [stats, setStats] = useState<DojoStats>(() => loadStats());

  const scenario = SAMPLE_CASES[index] ?? SAMPLE_CASES[0];
  const report = useMemo(
    () =>
      analyzeMessage(scenario.message, {
        sender: scenario.sender,
        channel: scenario.channel,
        jurisdiction: scenario.jurisdiction,
      }),
    [scenario],
  );

  function saveStats(next: DojoStats) {
    setStats(next);
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function submitGuess(choice: 'scam' | 'safe') {
    if (guess !== null) return;
    setGuess(choice);
    const isCorrect = (choice === 'scam') === scenario.isScam;
    const nextStreak = isCorrect ? stats.streak + 1 : 0;
    saveStats({
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect ? 1 : 0),
      streak: nextStreak,
      bestStreak: Math.max(stats.bestStreak, nextStreak),
      history: {
        ...stats.history,
        [scenario.id]: isCorrect ? 'right' : 'wrong',
      },
    });
  }

  function goToScenario(nextIdx: number) {
    setIndex(nextIdx);
    setGuess(null);
    setShowHint(false);
    setRedactMode(false);
  }

  const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const isRight = guess !== null && (guess === 'scam') === scenario.isScam;

  return (
    <div id="scam-dojo-view">
      <div className="practice-head">
        <div>
          <h1 className="page-title">Practice spotting scams</h1>
          <p className="page-desc">
            Real-world examples. Decide whether each message looks suspicious or safe.
          </p>
        </div>
        <div className="practice-stats" id="dojo-stats">
          {stats.correct}/{stats.answered} right · {accuracy}% · streak {stats.streak}
        </div>
      </div>

      <div className="practice-card">
        <div className="practice-meta">
          <span>
            Scenario {index + 1} of {SAMPLE_CASES.length} · {scenario.channel}
          </span>
          <span className="mono">{scenario.sender}</span>
        </div>

        {guess === null ? (
          <p className="practice-msg">{scenario.message}</p>
        ) : (
          <HighlightedTranscript
            report={report}
            redactMode={redactMode}
            onToggleRedact={() => setRedactMode((v) => !v)}
            idPrefix="dojo"
          />
        )}

        {guess === null && showHint && scenario.dojoHint && (
          <p className="practice-hint">{scenario.dojoHint}</p>
        )}
      </div>

      {guess === null ? (
        <div className="practice-actions">
          <button
            id="dojo-guess-scam-btn"
            type="button"
            className="btn btn-primary"
            onClick={() => submitGuess('scam')}
          >
            Scam / suspicious
          </button>
          <button
            id="dojo-guess-safe-btn"
            type="button"
            className="btn"
            onClick={() => submitGuess('safe')}
          >
            Looks safe
          </button>
          {scenario.dojoHint && !showHint && (
            <button
              id="dojo-hint-btn"
              type="button"
              className="link-btn"
              onClick={() => setShowHint(true)}
            >
              Show hint
            </button>
          )}
        </div>
      ) : (
        <div className="practice-result" id="dojo-reveal">
          <h2 className="verdict-heading">
            {isRight ? 'Correct.' : 'Not quite.'}{' '}
            <span className={scenario.isScam ? 'risk-critical' : 'risk-low'}>
              {scenario.isScam ? 'This is a scam' : 'This looks safe'} ({report.riskScore}/100)
            </span>
          </h2>
          {scenario.dojoTakeaway && (
            <p className="verdict-summary" style={{ marginBottom: 16 }}>
              {scenario.dojoTakeaway}
            </p>
          )}
          <div className="action-row">
            <button
              id="dojo-next-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => goToScenario((index + 1) % SAMPLE_CASES.length)}
            >
              Next scenario
            </button>
            <button
              id="dojo-open-lab-btn"
              type="button"
              className="link-btn"
              onClick={() => onOpenInLab(scenario)}
            >
              Open full breakdown
            </button>
          </div>
        </div>
      )}

      <div className="practice-steps" aria-label="Jump to scenario">
        {SAMPLE_CASES.map((s, i) => {
          const hist = stats.history[s.id];
          const cls = [
            'step-btn',
            i === index ? 'is-current' : '',
            hist === 'right' ? 'is-right' : hist === 'wrong' ? 'is-wrong' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={s.id}
              id={`dojo-step-${i}`}
              type="button"
              className={cls}
              onClick={() => goToScenario(i)}
              aria-label={`Scenario ${i + 1}: ${s.title}`}
            >
              {i + 1}
            </button>
          );
        })}
        {stats.answered > 0 && (
          <button
            id="dojo-reset-stats-btn"
            type="button"
            className="link-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => {
              saveStats({ ...EMPTY_STATS });
              setGuess(null);
            }}
          >
            Reset score
          </button>
        )}
      </div>
    </div>
  );
}
