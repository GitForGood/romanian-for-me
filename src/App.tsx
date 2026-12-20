import { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Layers,
  Settings,
  Sparkles,
} from 'lucide-react';
import { AiTutorView } from './components/AiTutorView';
import { CoursePathView } from './components/CoursePathView';
import { LessonView } from './components/LessonView';
import { ReferenceView } from './components/ReferenceView';
import { SettingsView } from './components/SettingsView';
import { SrsView } from './components/SrsView';
import { allLessons, getLessonById } from './data';
import type { CustomSrsCard, Lesson, UserProgress } from './types';
import {
  createInitialSrsState,
  isCardDue,
  reviewSrsCard,
  type SrsRating,
} from './utils/srs';
import {
  getDefaultProgress,
  loadProgress,
  recordStudyToday,
  saveProgress,
} from './utils/storage';

type NavTab = 'path' | 'srs' | 'reference' | 'ai' | 'settings';

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeTab, setActiveTab] = useState<NavTab>('path');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [aiContextLessonId, setAiContextLessonId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const activeLesson = activeLessonId
    ? getLessonById(activeLessonId)
    : undefined;

  const nextLesson = useMemo(() => {
    if (!activeLesson) return undefined;
    const idx = allLessons.findIndex((l) => l.id === activeLesson.id);
    return idx >= 0 && idx + 1 < allLessons.length
      ? allLessons[idx + 1]
      : undefined;
  }, [activeLesson]);

  const aiContextLesson = aiContextLessonId
    ? getLessonById(aiContextLessonId)
    : undefined;

  const { dueSrsCount, totalSrsCount } = useMemo(() => {
    const now = new Date();
    const ids = new Set<string>([
      ...Object.keys(progress.srsStates),
      ...progress.customCards.map((c) => c.id),
    ]);
    let due = 0;
    for (const id of ids) {
      const state = progress.srsStates[id] ?? createInitialSrsState(id, now);
      if (isCardDue(state, now)) due += 1;
    }
    return { dueSrsCount: due, totalSrsCount: ids.size };
  }, [progress.srsStates, progress.customCards]);

  function handleOpenLesson(lessonId: string) {
    setActiveLessonId(lessonId);
    setActiveTab('path');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleFinishExercises(
    lessonId: string,
    score: number,
    total: number,
  ) {
    setProgress((prev) => {
      const prevScore = prev.lessonScores[lessonId];
      const completedLessonIds = prev.completedLessonIds.includes(lessonId)
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, lessonId];
      return {
        ...prev,
        completedLessonIds,
        lessonScores: {
          ...prev.lessonScores,
          [lessonId]: {
            best: Math.max(score, prevScore?.best ?? 0),
            total,
            lastCompletedIso: new Date().toISOString(),
          },
        },
        studyDays: recordStudyToday(prev.studyDays),
      };
    });
  }

  function handleAddLessonSrs(lesson: Lesson) {
    const now = new Date();
    setProgress((prev) => {
      const nextStates = { ...prev.srsStates };
      for (const card of lesson.srsCards) {
        if (!nextStates[card.id]) {
          nextStates[card.id] = createInitialSrsState(card.id, now);
        }
      }
      const addedLessonSrsIds = prev.addedLessonSrsIds.includes(lesson.id)
        ? prev.addedLessonSrsIds
        : [...prev.addedLessonSrsIds, lesson.id];
      return {
        ...prev,
        srsStates: nextStates,
        addedLessonSrsIds,
      };
    });
  }

  function handleRateSrsCard(cardId: string, rating: SrsRating) {
    const now = new Date();
    setProgress((prev) => {
      const existing =
        prev.srsStates[cardId] ?? createInitialSrsState(cardId, now);
      const updated = reviewSrsCard(existing, rating, now);
      return {
        ...prev,
        srsStates: {
          ...prev.srsStates,
          [cardId]: updated,
        },
        studyDays: recordStudyToday(prev.studyDays),
      };
    });
  }

  function handleAddCustomCard(
    card: Omit<CustomSrsCard, 'id' | 'createdIso'>,
  ) {
    const now = new Date();
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newCard: CustomSrsCard = {
      ...card,
      id,
      createdIso: now.toISOString(),
    };
    setProgress((prev) => ({
      ...prev,
      customCards: [newCard, ...prev.customCards],
      srsStates: {
        ...prev.srsStates,
        [id]: createInitialSrsState(id, now),
      },
    }));
  }

  function handleDeleteCustomCard(cardId: string) {
    setProgress((prev) => {
      const nextStates = { ...prev.srsStates };
      delete nextStates[cardId];
      return {
        ...prev,
        customCards: prev.customCards.filter((c) => c.id !== cardId),
        srsStates: nextStates,
      };
    });
  }

  function handleUpdateGemini(apiKey: string, model: string) {
    setProgress((prev) => ({
      ...prev,
      geminiApiKey: apiKey,
      geminiModel: model,
    }));
  }

  function handleNavClick(tab: NavTab) {
    setActiveTab(tab);
    if (tab !== 'path') {
      setActiveLessonId(null);
    } else {
      setActiveLessonId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof BookOpen;
    badge?: number;
  }> = [
    { id: 'path', label: 'Kursstig', icon: BookOpen },
    { id: 'srs', label: 'Repetition', icon: Layers, badge: dueSrsCount },
    { id: 'reference', label: 'Mönsterbank', icon: BookMarked },
    { id: 'ai', label: 'AI-lärare', icon: Sparkles },
    { id: 'settings', label: 'Inställningar', icon: Settings },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => handleNavClick('path')}
          >
            <span className="brand-mark" aria-hidden="true">
              P
            </span>
            <span>
              <span className="brand-title">Pas cu Pas</span>
              <span className="brand-sub">Rumänska · A1 → B1</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Huvudmeny">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                >
                  <Icon size={16} />
                  {item.label}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="nav-badge">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="main-container">
        {activeTab === 'path' && activeLesson ? (
          <LessonView
            key={activeLesson.id}
            lesson={activeLesson}
            nextLesson={nextLesson}
            isCompleted={progress.completedLessonIds.includes(activeLesson.id)}
            isSrsAdded={progress.addedLessonSrsIds.includes(activeLesson.id)}
            onBack={() => setActiveLessonId(null)}
            onFinishExercises={handleFinishExercises}
            onAddLessonSrs={handleAddLessonSrs}
            onOpenLesson={handleOpenLesson}
            onAskAiAboutLesson={(lesson) => {
              setAiContextLessonId(lesson.id);
              setActiveTab('ai');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeTab === 'path' ? (
          <CoursePathView
            progress={progress}
            dueSrsCount={dueSrsCount}
            totalSrsCount={totalSrsCount}
            onOpenLesson={handleOpenLesson}
            onGoToSrs={() => handleNavClick('srs')}
          />
        ) : activeTab === 'srs' ? (
          <SrsView
            progress={progress}
            onRateCard={handleRateSrsCard}
            onAddLessonSrs={handleAddLessonSrs}
            onAddCustomCard={handleAddCustomCard}
            onDeleteCustomCard={handleDeleteCustomCard}
          />
        ) : activeTab === 'reference' ? (
          <ReferenceView />
        ) : activeTab === 'ai' ? (
          <AiTutorView
            progress={progress}
            contextLesson={aiContextLesson}
            onGoToSettings={() => handleNavClick('settings')}
            onClearContextLesson={() => setAiContextLessonId(null)}
          />
        ) : (
          <SettingsView
            progress={progress}
            onUpdateGemini={handleUpdateGemini}
            onImportProgress={(next) => setProgress(next)}
            onResetProgress={() =>
              setProgress({
                ...getDefaultProgress(),
                geminiApiKey: progress.geminiApiKey,
                geminiModel: progress.geminiModel,
              })
            }
          />
        )}
      </main>

      <nav className="mobile-nav" aria-label="Mobilmeny">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              <Icon size={19} />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
