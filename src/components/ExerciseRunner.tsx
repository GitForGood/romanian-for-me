import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { Exercise } from '../types';
import { checkRomanianAnswer, speakRomanian } from '../utils/romanian';
import { DiacriticBar } from './DiacriticBar';

interface ExerciseRunnerProps {
  exercises: Exercise[];
  onComplete: (score: number, total: number) => void;
}

interface CheckedState {
  isCorrect: boolean;
  isDiacriticReminder?: boolean;
  matchedAnswer?: string;
  missingDiacritics?: string[];
  explanation: string;
}

function stableShuffle(items: string[], seedStr: string): string[] {
  const arr = items.map((value, idx) => ({ value, key: `${value}-${idx}` }));
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.map((x) => x.value);
}

export function ExerciseRunner({ exercises, onComplete }: ExerciseRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [textInput, setTextInput] = useState('');
  const [placedIndices, setPlacedIndices] = useState<number[]>([]);
  const [checked, setChecked] = useState<CheckedState | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const exercise = exercises[currentIndex];

  const builderBank = useMemo(() => {
    if (exercise.type !== 'builder') return [];
    const all = [...exercise.correctTokens, ...(exercise.distractors ?? [])];
    return stableShuffle(all, exercise.id);
  }, [exercise]);

  function resetQuestionState() {
    setSelectedChoice(null);
    setTextInput('');
    setPlacedIndices([]);
    setChecked(null);
  }

  function handleInsertDiacritic(char: string) {
    const el = inputRef.current;
    if (!el) {
      setTextInput((prev) => prev + char);
      return;
    }
    const start = el.selectionStart ?? textInput.length;
    const end = el.selectionEnd ?? textInput.length;
    const next = textInput.slice(0, start) + char + textInput.slice(end);
    setTextInput(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + char.length, start + char.length);
    });
  }

  function handleChoiceSelect(idx: number) {
    if (checked || exercise.type !== 'choice') return;
    setSelectedChoice(idx);
    const isCorrect = idx === exercise.correctIndex;
    if (isCorrect) setCorrectCount((c) => c + 1);
    setChecked({
      isCorrect,
      explanation: exercise.summaryExplanation,
    });
  }

  function handleCheckText() {
    if (checked) return;
    if (exercise.type !== 'fill' && exercise.type !== 'translate') return;
    const result = checkRomanianAnswer(textInput, exercise.acceptedAnswers);
    const isCorrect =
      result.status === 'exact' || result.status === 'diacritic_reminder';
    if (isCorrect) setCorrectCount((c) => c + 1);
    setChecked({
      isCorrect,
      isDiacriticReminder: result.status === 'diacritic_reminder',
      matchedAnswer: result.matchedAnswer ?? exercise.acceptedAnswers[0],
      missingDiacritics: result.missingDiacritics,
      explanation: exercise.explanation,
    });
  }

  function handleCheckBuilder() {
    if (checked || exercise.type !== 'builder') return;
    const userTokens = placedIndices.map((idx) => builderBank[idx]);
    const userSentence = userTokens.join(' ');
    const correctSentence = exercise.correctTokens.join(' ');
    const result = checkRomanianAnswer(userSentence, [correctSentence]);
    const isCorrect = result.status === 'exact';
    if (isCorrect) setCorrectCount((c) => c + 1);
    setChecked({
      isCorrect,
      matchedAnswer: correctSentence,
      explanation: exercise.explanation,
    });
  }

  function handleNext() {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((i) => i + 1);
      resetQuestionState();
    } else {
      onComplete(correctCount, exercises.length);
    }
  }

  function handleRetryAll() {
    setCurrentIndex(0);
    setCorrectCount(0);
    resetQuestionState();
  }

  const progressPct = ((currentIndex + (checked ? 1 : 0)) / exercises.length) * 100;

  return (
    <div className="card">
      <div className="exercise-progress">
        <span className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
          Övning {currentIndex + 1} av {exercises.length}
        </span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={handleRetryAll}
          title="Börja om övningarna"
        >
          <RotateCcw size={14} />
          Börja om
        </button>
      </div>

      {/* CHOICE */}
      {exercise.type === 'choice' && (
        <div>
          <span className="tag-pill tag-general" style={{ marginBottom: '0.5rem' }}>
            Mönsterval
          </span>
          <h3 style={{ margin: '0.25rem 0 0.35rem', fontSize: '1.2rem' }}>
            {exercise.prompt}
          </h3>
          {exercise.context && (
            <p className="muted" style={{ margin: '0 0 0.75rem' }}>
              {exercise.context}
            </p>
          )}
          <div className="choice-list">
            {exercise.options.map((opt, idx) => {
              let cls = 'choice-btn';
              if (checked) {
                if (idx === selectedChoice && idx === exercise.correctIndex) {
                  cls += ' selected-correct';
                } else if (idx === selectedChoice) {
                  cls += ' selected-wrong';
                } else if (idx === exercise.correctIndex) {
                  cls += ' reveal-correct';
                }
              }
              return (
                <button
                  key={opt.text}
                  type="button"
                  className={cls}
                  disabled={Boolean(checked)}
                  onClick={() => handleChoiceSelect(idx)}
                >
                  <div style={{ fontWeight: 600 }}>{opt.text}</div>
                  {checked &&
                    (idx === selectedChoice || idx === exercise.correctIndex) && (
                      <div className="choice-explanation">{opt.explanation}</div>
                    )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* FILL IN THE BLANK */}
      {exercise.type === 'fill' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (checked) handleNext();
            else handleCheckText();
          }}
        >
          <span className="tag-pill tag-verb" style={{ marginBottom: '0.5rem' }}>
            Lucktext · Böjning
          </span>
          <h3 style={{ margin: '0.25rem 0 0.35rem', fontSize: '1.2rem' }}>
            {exercise.prompt}
          </h3>
          {exercise.hint && (
            <p className="muted" style={{ margin: '0 0 0.5rem', fontSize: '0.88rem' }}>
              Tips: {exercise.hint}
            </p>
          )}

          <div className="fill-sentence">
            <span>{exercise.sentenceBefore}</span>
            <input
              ref={inputRef}
              type="text"
              className="fill-inline-input"
              value={textInput}
              disabled={Boolean(checked)}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="skriv här..."
              autoComplete="off"
              autoFocus
            />
            <span>{exercise.sentenceAfter}</span>
          </div>

          {!checked && <DiacriticBar onInsert={handleInsertDiacritic} />}

          {!checked && (
            <div style={{ marginTop: '1rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!textInput.trim()}
              >
                Kontrollera svar
              </button>
            </div>
          )}
        </form>
      )}

      {/* SENTENCE BUILDER */}
      {exercise.type === 'builder' && (
        <div>
          <span className="tag-pill tag-case" style={{ marginBottom: '0.5rem' }}>
            Meningsbyggare
          </span>
          <h3 style={{ margin: '0.25rem 0 0.25rem', fontSize: '1.2rem' }}>
            Bygg meningen på rumänska:
          </h3>
          <p style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0.25rem 0' }}>
            „{exercise.promptSv}”
          </p>
          {exercise.hint && (
            <p className="muted" style={{ margin: '0 0 0.5rem', fontSize: '0.86rem' }}>
              Tips: {exercise.hint}
            </p>
          )}

          <div className="builder-zone" aria-label="Din mening">
            {placedIndices.length === 0 ? (
              <span className="muted" style={{ fontSize: '0.88rem' }}>
                Klicka på orden nedan i rätt ordning...
              </span>
            ) : (
              placedIndices.map((bankIdx, pos) => (
                <button
                  key={`${bankIdx}-${pos}`}
                  type="button"
                  className="token-chip placed"
                  disabled={Boolean(checked)}
                  onClick={() =>
                    setPlacedIndices((prev) => prev.filter((_, i) => i !== pos))
                  }
                >
                  {builderBank[bankIdx]}
                </button>
              ))
            )}
          </div>

          <div className="builder-bank" aria-label="Ordval">
            {builderBank.map((token, idx) => {
              const isUsed = placedIndices.includes(idx);
              return (
                <button
                  key={`${token}-${idx}`}
                  type="button"
                  className="token-chip"
                  disabled={Boolean(checked) || isUsed}
                  style={{ opacity: isUsed ? 0.3 : 1 }}
                  onClick={() => setPlacedIndices((prev) => [...prev, idx])}
                >
                  {token}
                </button>
              );
            })}
          </div>

          {!checked && (
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={placedIndices.length === 0}
                onClick={handleCheckBuilder}
              >
                Kontrollera mening
              </button>
              {placedIndices.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setPlacedIndices([])}
                >
                  Rensa
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ACTIVE TRANSLATION */}
      {exercise.type === 'translate' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (checked) handleNext();
            else handleCheckText();
          }}
        >
          <span className="tag-pill tag-pronoun" style={{ marginBottom: '0.5rem' }}>
            Aktiv översättning · SV → RO
          </span>
          <h3 style={{ margin: '0.25rem 0 0.25rem', fontSize: '1.2rem' }}>
            Översätt till rumänska:
          </h3>
          <p style={{ fontSize: '1.15rem', fontWeight: 600, margin: '0.35rem 0 0.5rem' }}>
            „{exercise.promptSv}”
          </p>
          {exercise.hint && (
            <p className="muted" style={{ margin: '0 0 0.75rem', fontSize: '0.88rem' }}>
              Tips: {exercise.hint}
            </p>
          )}

          <input
            ref={inputRef}
            type="text"
            className="text-input"
            value={textInput}
            disabled={Boolean(checked)}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Skriv din rumänska översättning..."
            autoComplete="off"
            autoFocus
          />

          {!checked && <DiacriticBar onInsert={handleInsertDiacritic} />}

          {!checked && (
            <div style={{ marginTop: '1rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!textInput.trim()}
              >
                Kontrollera översättning
              </button>
            </div>
          )}
        </form>
      )}

      {/* FEEDBACK BANNER */}
      {checked && (
        <div
          className={`feedback-banner ${
            checked.isDiacriticReminder
              ? 'warn'
              : checked.isCorrect
                ? 'success'
                : 'error'
          }`}
        >
          <div className="feedback-title">
            {checked.isDiacriticReminder ? (
              <>
                <AlertTriangle size={18} />
                Rätt svar – snäll påminnelse om diakriter!
              </>
            ) : checked.isCorrect ? (
              <>
                <CheckCircle2 size={18} />
                Helt rätt!
              </>
            ) : (
              <>
                <XCircle size={18} />
                Inte riktigt – här är mönstret:
              </>
            )}
          </div>

          {checked.matchedAnswer && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '0.35rem',
                fontWeight: 700,
              }}
            >
              <span>
                {checked.isDiacriticReminder
                  ? `Korrekt stavning: ${checked.matchedAnswer}`
                  : checked.isCorrect
                    ? checked.matchedAnswer
                    : `Rätt svar: ${checked.matchedAnswer}`}
              </span>
              <button
                type="button"
                className="speak-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => speakRomanian(checked.matchedAnswer ?? '')}
                title="Lyssna på uttal"
              >
                <Volume2 size={14} />
              </button>
            </div>
          )}

          {checked.isDiacriticReminder &&
            checked.missingDiacritics &&
            checked.missingDiacritics.length > 0 && (
              <p style={{ margin: '0 0 0.35rem', fontSize: '0.86rem' }}>
                Kom ihåg tecknen:{' '}
                <strong>{checked.missingDiacritics.join(', ')}</strong> (du kan
                klicka på snabbknapparna under fältet).
              </p>
            )}

          <p style={{ margin: 0 }}>{checked.explanation}</p>

          <div style={{ marginTop: '0.95rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
            >
              {currentIndex + 1 < exercises.length
                ? 'Nästa övning'
                : 'Avsluta & gå till SRS'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
