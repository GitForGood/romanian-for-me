import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import { allLessons } from '../data';
import type { CefrLevel, Lesson, UserProgress } from '../types';
import { GrammarBadge, GrammarLegend } from './GrammarBadge';

interface CoursePathViewProps {
  progress: UserProgress;
  dueSrsCount: number;
  totalSrsCount: number;
  onOpenLesson: (lessonId: string) => void;
  onGoToSrs: () => void;
}

const LEVEL_INFO: Record<CefrLevel, { title: string; desc: string }> = {
  A1: {
    title: 'Nivå A1 — Grunden & mönstren',
    desc: 'Uttal, de tre genusen, bestämd slutartikel, plural, presensverb och adjektiv.',
  },
  A2: {
    title: 'Nivå A2 — Bygga riktiga meningar',
    desc: 'Dåtid (perfect compus), konjunktiv med să, genitiv/dativ, vardagsframtid och reflexiva verb.',
  },
  B1: {
    title: 'Nivå B1 — Flyt & nyanser',
    desc: 'Klitiska pronomen (îmi place, l-am văzut), imperfekt, konditionalis och bisatser.',
  },
};

export function CoursePathView({
  progress,
  dueSrsCount,
  totalSrsCount,
  onOpenLesson,
  onGoToSrs,
}: CoursePathViewProps) {
  const completedCount = progress.completedLessonIds.length;
  const totalLessons = allLessons.length;

  const nextLesson: Lesson =
    allLessons.find((l) => !progress.completedLessonIds.includes(l.id)) ??
    allLessons[allLessons.length - 1];

  const levels: CefrLevel[] = ['A1', 'A2', 'B1'];

  return (
    <div>
      <section className="hero-card">
        <div>
          <span className={`level-badge level-${nextLesson.level}`}>
            Nästa steg · Lektion {nextLesson.number}
          </span>
          <h1>
            {completedCount === 0
              ? 'Välkommen till Pas cu Pas!'
              : completedCount === totalLessons
                ? 'Du har klarat hela grundstigen!'
                : `Fortsätt: ${nextLesson.title}`}
          </h1>
          <p>
            {completedCount === 0
              ? 'Lär dig rumänsk grammatik i korta 5–10 minuters pass med tydliga mönster, svenska paralleller och aktiv övning.'
              : nextLesson.subtitle}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenLesson(nextLesson.id)}
          >
            {completedCount === 0 ? 'Börja lektion 1' : 'Öppna lektionen'}
            <ArrowRight size={17} />
          </button>
          {dueSrsCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onGoToSrs}
            >
              <Layers size={16} />
              Repetera ({dueSrsCount})
            </button>
          )}
        </div>
      </section>

      <section className="stats-row" aria-label="Studieöversikt">
        <div className="stat-tile">
          <div className="stat-icon">
            <BookOpen size={19} />
          </div>
          <div>
            <div className="stat-value">
              {completedCount} / {totalLessons}
            </div>
            <div className="stat-label">Avklarade lektioner</div>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--fem-bg)', color: 'var(--fem-fg)' }}>
            <Layers size={19} />
          </div>
          <div>
            <div className="stat-value">{dueSrsCount}</div>
            <div className="stat-label">
              Att repetera idag ({totalSrsCount} i SRS)
            </div>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--verb-bg)', color: 'var(--verb-fg)' }}>
            <Sparkles size={19} />
          </div>
          <div>
            <div className="stat-value">{progress.studyDays.length}</div>
            <div className="stat-label">Studiedagar loggade</div>
          </div>
        </div>
      </section>

      <GrammarLegend />

      {levels.map((level) => {
        const levelLessons = allLessons.filter((l) => l.level === level);
        const levelDone = levelLessons.filter((l) =>
          progress.completedLessonIds.includes(l.id),
        ).length;

        return (
          <section key={level} className="level-section">
            <div className="level-header">
              <div>
                <h2>
                  <span className={`level-badge level-${level}`}>{level}</span>
                  {LEVEL_INFO[level].title}
                </h2>
                <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                  {LEVEL_INFO[level].desc}
                </p>
              </div>
              <span className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                {levelDone} / {levelLessons.length} klara
              </span>
            </div>

            <div className="lesson-grid">
              {levelLessons.map((lesson) => {
                const isDone = progress.completedLessonIds.includes(lesson.id);
                const score = progress.lessonScores[lesson.id];
                const hasSrs = progress.addedLessonSrsIds.includes(lesson.id);

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    className={`lesson-card ${isDone ? 'completed' : ''}`}
                    onClick={() => onOpenLesson(lesson.id)}
                  >
                    <div className="lesson-card-top">
                      <span className="lesson-num">Lektion {lesson.number}</span>
                      {isDone ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            color: 'var(--success-fg)',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                          }}
                        >
                          <CheckCircle2 size={15} />
                          Klar{score ? ` (${score.best}/${score.total})` : ''}
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            color: 'var(--ink-muted)',
                            fontSize: '0.78rem',
                          }}
                        >
                          <Clock size={14} />~{lesson.estimatedMinutes} min
                        </span>
                      )}
                    </div>

                    <h3>{lesson.title}</h3>
                    <p>{lesson.subtitle}</p>

                    <div className="tag-row">
                      {lesson.tags.map((t) => (
                        <GrammarBadge key={t} tag={t} />
                      ))}
                    </div>

                    <div className="lesson-card-footer">
                      <span>{lesson.exercises.length} övningar</span>
                      <span>
                        {hasSrs
                          ? '✓ I SRS'
                          : `+ ${lesson.srsCards.length} SRS-kort`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
