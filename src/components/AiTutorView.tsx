import { useRef, useState } from 'react';
import {
  KeyRound,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Lesson, UserProgress } from '../types';
import { callGemini, type GeminiMessage } from '../utils/gemini';
import { DiacriticBar } from './DiacriticBar';

interface AiTutorViewProps {
  progress: UserProgress;
  contextLesson?: Lesson;
  onGoToSettings: () => void;
  onClearContextLesson: () => void;
}

const QUICK_PROMPTS = [
  {
    label: 'Rätta min mening',
    template:
      'Kan du rätta denna rumänska mening och förklara grammatiken bakom varje ändring?\n\nMin mening: ',
  },
  {
    label: 'Skapa 3 extra övningar',
    template:
      'Ge mig 3 korta översättningsövningar (svenska → rumänska) på A1/A2-nivå om bestämd form och neutrum. Visa INTE facit ännu, låt mig svara först!',
  },
  {
    label: 'Förklara en Duolingo-mening',
    template:
      'Jag stötte på denna rumänska mening och förstår inte varför orden böjs så här:\n\n',
  },
];

export function AiTutorView({
  progress,
  contextLesson,
  onGoToSettings,
  onClearContextLesson,
}: AiTutorViewProps) {
  const [messages, setMessages] = useState<GeminiMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);

  const hasKey = Boolean(progress.geminiApiKey.trim());

  function handleInsertDiacritic(ch: string) {
    const el = textAreaRef.current;
    if (!el) {
      setInput((prev) => prev + ch);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const next = input.slice(0, start) + ch + input.slice(end);
    setInput(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  }

  async function handleSend(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading || !hasKey) return;

    const nextMessages: GeminiMessage[] = [
      ...messages,
      { role: 'user', text: trimmed },
    ];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const contextNote = contextLesson
        ? `Eleven tittar just nu på ${contextLesson.level} Lektion ${contextLesson.number}: "${contextLesson.title}" (${contextLesson.summary}).`
        : `Eleven har klarat ${progress.completedLessonIds.length} lektioner hittills.`;

      const reply = await callGemini({
        apiKey: progress.geminiApiKey,
        model: progress.geminiModel,
        messages: nextMessages,
        contextNote,
      });

      setMessages([...nextMessages, { role: 'model', text: reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Okänt fel vid anrop.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.65rem' }}>
            AI-lärare (Gemini)
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Valfritt tillägg för fri meningsrättning, förklaringar av egna
            exempel och extra övningar på svenska.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
          >
            <Trash2 size={15} />
            Rensa chatt
          </button>
        )}
      </div>

      {!hasKey ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.25rem' }}>
          <KeyRound
            size={36}
            style={{ color: 'var(--brand)', marginBottom: '0.6rem' }}
          />
          <h2 style={{ margin: '0 0 0.45rem' }}>
            Ingen Gemini API-nyckel tillagd ännu
          </h2>
          <p
            className="muted"
            style={{ maxWidth: 500, margin: '0 auto 1.25rem', fontSize: '0.93rem' }}
          >
            Hela kursen (A1–B1), övningarna, Mönsterbanken och SRS fungerar helt
            utan AI-nyckel. Om du vill testa fri meningsrättning och chatt kan
            du klistra in en kostnadsfri Gemini API-nyckel från Google AI Studio
            i inställningarna – den sparas bara lokalt i din webbläsare.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onGoToSettings}
          >
            Öppna Inställningar
          </button>
        </div>
      ) : (
        <div className="card">
          {contextLesson && (
            <div
              className="card-subtle"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                marginBottom: '1rem',
                padding: '0.65rem 0.95rem',
              }}
            >
              <span style={{ fontSize: '0.86rem' }}>
                <Sparkles
                  size={14}
                  style={{ verticalAlign: '-2px', marginRight: '0.35rem', color: 'var(--brand)' }}
                />
                Lektionskontext aktiv:{' '}
                <strong>
                  {contextLesson.level} · {contextLesson.title}
                </strong>
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClearContextLesson}
              >
                Ta bort
              </button>
            </div>
          )}

          {messages.length === 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <p
                className="muted"
                style={{ fontSize: '0.86rem', margin: '0 0 0.55rem' }}
              >
                Snabbstarta en fråga:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setInput(qp.template);
                      requestAnimationFrame(() => textAreaRef.current?.focus());
                    }}
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.length > 0 && (
            <div className="chat-messages">
              {messages.map((m, idx) => (
                <div key={idx} className={`chat-bubble ${m.role}`}>
                  {m.text}
                </div>
              ))}
              {loading && (
                <div className="chat-bubble model" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Loader2 size={16} className="spin" />
                  Tänker...
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="feedback-banner error" style={{ marginBottom: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSend}>
            <textarea
              ref={textAreaRef}
              rows={3}
              className="text-area"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Skriv en rumänsk mening du vill få rättad, eller ställ en grammatikfråga på svenska..."
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
                marginTop: '0.6rem',
              }}
            >
              <DiacriticBar onInsert={handleInsertDiacritic} />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !input.trim()}
              >
                <Send size={15} />
                Skicka
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
