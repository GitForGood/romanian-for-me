import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  Lightbulb,
  PenTool,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { Lesson, LessonBlock } from '../types';
import { speakRomanian } from '../utils/romanian';
import { ExerciseRunner } from './ExerciseRunner';
import { GrammarBadge } from './GrammarBadge';

interface LessonViewProps {
  lesson: Lesson;
  nextLesson?: Lesson;
  isCompleted: boolean;
  isSrsAdded: boolean;
  onBack: () => void;
  onFinishExercises: (lessonId: string, score: number, total: number) => void;
  onAddLessonSrs: (lesson: Lesson) => void;
  onOpenLesson: (lessonId: string) => void;
  onAskAiAboutLesson: (lesson: Lesson) => void;
}

type LessonStep = 'learn' | 'practice' | 'srs';

function renderBlock(block: LessonBlock, idx: number) {
  switch (block.type) {
    case 'text':
      return (
        <div key={idx} className="card block-text">
          {block.title && <h3>{block.title}</h3>}
          {block.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      );

    case 'swedish_bridge':
      return (
        <div key={idx} className="bridge-box">
          <h3>
            <Compass size={18} />
            {block.title}
          </h3>
          <p style={{ margin: 0 }}>{block.body}</p>
          {block.pairs && block.pairs.length > 0 && (
            <div className="bridge-pairs">
              {block.pairs.map((pair, i) => (
                <div key={i} className="bridge-pair">
                  <div>{pair.sv}</div>
                  <div className="bridge-pair-ro">{pair.ro}</div>
                  {pair.note && (
                    <div className="bridge-pair-note">{pair.note}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case 'duolingo_tip':
      return (
        <div key={idx} className="duolingo-box">
          <h3>
            <Lightbulb size={18} />
            {block.title}
          </h3>
          <p style={{ margin: 0 }}>{block.body}</p>
        </div>
      );

    case 'rule':
      return (
        <div key={idx} className="rule-box">
          <h3>
            <Sparkles size={18} />
            {block.title}
          </h3>
          <ul>
            {block.points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </div>
      );

    case 'table':
      return (
        <div key={idx} className="card">
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.15rem' }}>
            {block.title}
          </h3>
          <div className="table-wrap">
            <table className="grammar-table">
              <thead>
                <tr>
                  {block.headers.map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={row.tag ? `row-tag-${row.tag}` : undefined}
                  >
                    {row.cells.map((cell, cIdx) => (
                      <td key={cIdx}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <p className="table-caption">{block.caption}</p>}
        </div>
      );

    case 'examples':
      return (
        <div key={idx} className="card">
          {block.title && (
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.15rem' }}>
              {block.title}
            </h3>
          )}
          <div className="example-list">
            {block.items.map((item, i) => (
              <div key={i} className="example-row">
                <div>
                  <div className="example-ro">{item.ro}</div>
                  <div className="example-sv">{item.sv}</div>
                  {item.note && <div className="example-note">{item.note}</div>}
                </div>
                <button
                  type="button"
                  className="speak-btn"
                  onClick={() => speakRomanian(item.ro)}
                  title="Lyssna på rumänskt uttal (webbläsarens röst)"
                  aria-label={`Lyssna på ${item.ro}`}
                >
                  <Volume2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      );
  }
}

export function LessonView({
  lesson,
  nextLesson,
  isCompleted,
  isSrsAdded,
  onBack,
  onFinishExercises,
  onAddLessonSrs,
  onOpenLesson,
  onAskAiAboutLesson,
}: LessonViewProps) {
  const [step, setStep] = useState<LessonStep>('learn');
  const [lastScore, setLastScore] = useState<{ score: number; total: number } | null>(
    null,
  );

  function handleExercisesComplete(score: number, total: number) {
    setLastScore({ score, total });
    onFinishExercises(lesson.id, score, total);
    setStep('srs');
  }

  return (
    <div>
      <div className="lesson-header-bar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={16} />
          Tillbaka till kursstigen
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onAskAiAboutLesson(lesson)}
        >
          <Sparkles size={15} />
          Fråga AI-läraren om lektionen
        </button>
      </div>

      <div className="lesson-hero" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap',
          }}
        >
          <span className={`level-badge level-${lesson.level}`}>
            {lesson.level} · Lektion {lesson.number}
          </span>
          {lesson.tags.map((t) => (
            <GrammarBadge key={t} tag={t} />
          ))}
          {isCompleted && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                color: 'var(--success-fg)',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={15} />
              Avklarad
            </span>
          )}
        </div>
        <h1>{lesson.title}</h1>
        <p>{lesson.summary}</p>
      </div>

      <div className="stepper" role="tablist" aria-label="Lektionens steg">
        <button
          type="button"
          role="tab"
          aria-selected={step === 'learn'}
          className={`step-btn ${step === 'learn' ? 'active' : ''}`}
          onClick={() => setStep('learn')}
        >
          <BookOpen size={16} />
          1. Förstå mönstret
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={step === 'practice'}
          className={`step-btn ${step === 'practice' ? 'active' : ''}`}
          onClick={() => setStep('practice')}
        >
          <PenTool size={16} />
          2. Öva aktivt ({lesson.exercises.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={step === 'srs'}
          className={`step-btn ${step === 'srs' ? 'active' : ''}`}
          onClick={() => setStep('srs')}
        >
          <Layers size={16} />
          3. Spara i SRS ({lesson.srsCards.length})
        </button>
      </div>

      {step === 'learn' && (
        <div className="lesson-content">
          {lesson.blocks.map((block, idx) => renderBlock(block, idx))}

          <div
            className="card-subtle"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <strong>Redo att testa mönstret?</strong>
              <div className="muted" style={{ fontSize: '0.86rem' }}>
                Du kan alltid klicka tillbaka på ”1. Förstå mönstret” under
                övningarna.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setStep('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Starta övningarna
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {step === 'practice' && (
        <ExerciseRunner
          key={lesson.id}
          exercises={lesson.exercises}
          onComplete={handleExercisesComplete}
        />
      )}

      {step === 'srs' && (
        <div className="card">
          {lastScore && (
            <div className="feedback-banner success" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
              <div className="feedback-title">
                <CheckCircle2 size={18} />
                Bra jobbat! Du fick {lastScore.score} av {lastScore.total} rätt.
              </div>
              <p style={{ margin: 0 }}>
                Lektionen är nu markerad som avklarad. Skicka gärna in
                nyckelkorten nedan i din Spaced Repetition så fastnar mönstren på
                lång sikt!
              </p>
            </div>
          )}

          <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.3rem' }}>
            Lektionens repetitionskort ({lesson.srsCards.length} st)
          </h2>
          <p className="muted" style={{ margin: '0 0 1rem', fontSize: '0.9rem' }}>
            Korten repeteras med smarta intervall (SM-2) i fliken Repetition.
          </p>

          <div className="example-list" style={{ marginBottom: '1.25rem' }}>
            {lesson.srsCards.map((card) => (
              <div key={card.id} className="example-row">
                <div>
                  <div style={{ marginBottom: '0.25rem' }}>
                    <GrammarBadge tag={card.tag} />
                  </div>
                  <div className="example-ro">{card.front}</div>
                  <div className="example-sv">→ {card.back}</div>
                  {card.note && <div className="example-note">{card.note}</div>}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            {isSrsAdded ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  color: 'var(--success-fg)',
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={18} />
                Korten finns redan i din SRS-kö!
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                onClick={() => onAddLessonSrs(lesson)}
              >
                <Layers size={16} />
                Lägg till alla {lesson.srsCards.length} kort i SRS
              </button>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep('practice')}
              >
                Öva igen
              </button>
              {nextLesson && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onOpenLesson(nextLesson.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Nästa: {nextLesson.title}
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
