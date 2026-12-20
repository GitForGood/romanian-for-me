import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { UserProgress } from '../types';
import {
  exportProgressJson,
  parseImportedProgress,
} from '../utils/storage';

interface SettingsViewProps {
  progress: UserProgress;
  onUpdateGemini: (apiKey: string, model: string) => void;
  onImportProgress: (next: UserProgress) => void;
  onResetProgress: () => void;
}

export function SettingsView({
  progress,
  onUpdateGemini,
  onImportProgress,
  onResetProgress,
}: SettingsViewProps) {
  const [apiKey, setApiKey] = useState(progress.geminiApiKey);
  const [model, setModel] = useState(progress.geminiModel || 'gemini-2.5-flash');
  const [savedNotice, setSavedNotice] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function handleSaveGemini(e: React.FormEvent) {
    e.preventDefault();
    onUpdateGemini(apiKey.trim(), model);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  function handleExport() {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pas-cu-pas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedProgress(String(reader.result ?? ''));
      if (!parsed) {
        setImportStatus('Filen kunde inte läsas som en giltig Pas cu Pas-backup.');
      } else {
        // Keep current Gemini API key if backup had empty key
        onImportProgress({
          ...parsed,
          geminiApiKey: parsed.geminiApiKey || progress.geminiApiKey,
        });
        setImportStatus('Framsteg och SRS-kort har återställts!');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.65rem' }}>
          Inställningar & Backup
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          All din data sparas lokalt i webbläsaren. Här kan du även koppla in
          valfri Gemini AI-handledare eller säkerhetskopiera dina framsteg.
        </p>
      </div>

      {/* Gemini settings */}
      <form className="card form-grid" onSubmit={handleSaveGemini}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <KeyRound size={19} style={{ color: 'var(--brand)' }} />
          <h2 style={{ margin: 0, fontSize: '1.22rem' }}>
            Valfri Gemini AI-koppling
          </h2>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
          Nyckeln sparas enbart i din lokala webbläsare (<code>localStorage</code>)
          och skickas enbart direkt från din webbläsare till Google Gemini API
          när du använder fliken AI-lärare.
        </p>

        <div>
          <label className="field-label" htmlFor="gemini-key">
            Gemini API-nyckel (valfritt)
          </label>
          <input
            id="gemini-key"
            type="password"
            className="text-input"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            autoComplete="off"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="gemini-model">
            Modell
          </label>
          <select
            id="gemini-model"
            className="select-input"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            <option value="gemini-2.5-flash">
              gemini-2.5-flash (Rekommenderad – snabb & tydlig)
            </option>
            <option value="gemini-2.5-pro">
              gemini-2.5-pro (Extra djup grammatisk analys)
            </option>
            <option value="gemini-2.0-flash">gemini-2.0-flash</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary">
            Spara AI-inställningar
          </button>
          {apiKey && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setApiKey('');
                onUpdateGemini('', model);
              }}
            >
              Rensa nyckel
            </button>
          )}
          {savedNotice && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                color: 'var(--success-fg)',
                fontWeight: 600,
                fontSize: '0.88rem',
              }}
            >
              <CheckCircle2 size={16} />
              Sparat!
            </span>
          )}
        </div>
      </form>

      {/* Export / Import */}
      <div className="card">
        <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.22rem' }}>
          Säkerhetskopia (Export / Import)
        </h2>
        <p className="muted" style={{ margin: '0 0 1rem', fontSize: '0.88rem' }}>
          Flytta dina avklarade lektioner, SRS-intervall och egna kort mellan
          dator och mobil (API-nyckeln exkluderas automatiskt ur exportfilen).
        </p>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
          >
            <Download size={16} />
            Exportera framsteg (.json)
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} />
            Importera backup (.json)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>

        {importStatus && (
          <p
            style={{
              margin: '0.75rem 0 0',
              fontSize: '0.88rem',
              fontWeight: 600,
              color: 'var(--brand)',
            }}
          >
            {importStatus}
          </p>
        )}
      </div>

      {/* Reset */}
      <div className="card">
        <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.22rem' }}>
          Nollställ studiehistorik
        </h2>
        <p className="muted" style={{ margin: '0 0 0.9rem', fontSize: '0.88rem' }}>
          Rensar avklarade lektioner, SRS-intervall och egna kort från denna
          webbläsare.
        </p>
        {!confirmReset ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={15} />
            Nollställ allt...
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--error-fg)' }}>
              Är du säker?
            </span>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: 'var(--error-fg)' }}
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
            >
              Ja, nollställ allt
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setConfirmReset(false)}
            >
              Avbryt
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
