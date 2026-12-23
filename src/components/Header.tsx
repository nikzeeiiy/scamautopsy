import type { AiConfig } from '../engine/types.ts';

export type AppView = 'lab' | 'dojo';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenAiModal: () => void;
  aiConfig: AiConfig;
}

export function Header({ activeView, onSelectView, onOpenAiModal, aiConfig }: HeaderProps) {
  const aiLabel =
    aiConfig.provider === 'none'
      ? 'Settings'
      : `AI: ${aiConfig.provider}`;

  return (
    <header className="topbar" id="site-header">
      <div className="topbar-inner">
        <button
          id="brand-home-btn"
          type="button"
          className="wordmark"
          onClick={() => onSelectView('lab')}
        >
          ScamAutopsy
        </button>

        <nav className="topnav" aria-label="Main navigation">
          <button
            id="nav-tab-lab"
            type="button"
            className={`topnav-link${activeView === 'lab' ? ' is-active' : ''}`}
            aria-current={activeView === 'lab' ? 'page' : undefined}
            onClick={() => onSelectView('lab')}
          >
            Check
          </button>
          <button
            id="nav-tab-dojo"
            type="button"
            className={`topnav-link${activeView === 'dojo' ? ' is-active' : ''}`}
            aria-current={activeView === 'dojo' ? 'page' : undefined}
            onClick={() => onSelectView('dojo')}
          >
            Practice
          </button>
          <button
            id="nav-tab-ai"
            type="button"
            className="topnav-link"
            onClick={onOpenAiModal}
          >
            {aiLabel}
          </button>
        </nav>
      </div>
    </header>
  );
}
