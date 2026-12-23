import { useState } from 'react';
import { DEFAULT_AI_CONFIG } from '../engine/index.ts';
import type { AiConfig, AiProvider } from '../engine/types.ts';

interface PrivacyAiModalProps {
  config: AiConfig;
  onSave: (next: AiConfig) => void;
  onClose: () => void;
}

const PROVIDERS: Array<{ id: AiProvider; label: string; defaultModel: string }> = [
  { id: 'none', label: 'Offline only', defaultModel: '' },
  { id: 'ollama', label: 'Ollama', defaultModel: 'llama3.2' },
  { id: 'gemini', label: 'Gemini', defaultModel: 'gemini-2.0-flash' },
  { id: 'openai', label: 'OpenAI', defaultModel: 'gpt-4o-mini' },
];

export function PrivacyAiModal({ config, onSave, onClose }: PrivacyAiModalProps) {
  const [draft, setDraft] = useState<AiConfig>({ ...config });

  function selectProvider(provider: AiProvider) {
    const meta = PROVIDERS.find((p) => p.id === provider);
    setDraft((prev) => ({
      ...prev,
      provider,
      model:
        prev.provider === provider && prev.model
          ? prev.model
          : (meta?.defaultModel ?? ''),
    }));
  }

  function handleSave() {
    onSave(draft);
    onClose();
  }

  return (
    <div
      className="overlay-backdrop is-centered"
      id="ai-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" id="ai-settings-modal">
        <div className="sheet-header">
          <div>
            <h2 className="sheet-title" id="ai-modal-title">
              Privacy &amp; AI settings
            </h2>
            <p className="sheet-subtitle">
              By default everything runs locally in your browser with no uploads.
            </p>
          </div>
          <button
            id="ai-modal-close-btn"
            type="button"
            className="link-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="sheet-body">
          <div className="field-group">
            <span className="field-label">Optional second opinion</span>
            <div className="provider-grid" role="group" aria-label="AI provider">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  id={`ai-provider-${p.id}`}
                  type="button"
                  className={`provider-btn${draft.provider === p.id ? ' is-active' : ''}`}
                  onClick={() => selectProvider(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="field-help">
              If enabled, only the redacted text (with personal info removed) is sent when you click
              “Ask AI for a second opinion”. Keys stay in browser storage only.
            </p>
          </div>

          {draft.provider === 'ollama' && (
            <div className="field-group">
              <label className="field-label" htmlFor="ai-ollama-url">
                Ollama address
              </label>
              <input
                id="ai-ollama-url"
                type="url"
                className="input mono"
                style={{ width: '100%' }}
                value={draft.ollamaUrl}
                onChange={(e) => setDraft({ ...draft, ollamaUrl: e.target.value })}
                placeholder="http://localhost:11434"
              />
            </div>
          )}

          {(draft.provider === 'gemini' || draft.provider === 'openai') && (
            <div className="field-group">
              <label className="field-label" htmlFor="ai-api-key">
                API key
              </label>
              <input
                id="ai-api-key"
                type="password"
                className="input mono"
                style={{ width: '100%' }}
                value={draft.apiKey}
                onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                placeholder="Paste your key (stored locally)"
                autoComplete="off"
              />
            </div>
          )}

          {draft.provider !== 'none' && (
            <div className="field-group">
              <label className="field-label" htmlFor="ai-model-input">
                Model
              </label>
              <input
                id="ai-model-input"
                type="text"
                className="input mono"
                style={{ width: '100%' }}
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
              />
            </div>
          )}
        </div>

        <div className="sheet-footer" style={{ justifyContent: 'space-between' }}>
          <button
            id="ai-reset-btn"
            type="button"
            className="link-btn"
            onClick={() => setDraft({ ...DEFAULT_AI_CONFIG })}
          >
            Reset to offline
          </button>
          <button
            id="ai-save-btn"
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
