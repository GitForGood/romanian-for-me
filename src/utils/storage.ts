import type { UserProgress } from '../types';

const STORAGE_KEY = 'pas_cu_pas_romanian_v1';

export function getTodayDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultProgress(): UserProgress {
  return {
    version: 1,
    completedLessonIds: [],
    lessonScores: {},
    srsStates: {},
    addedLessonSrsIds: [],
    customCards: [],
    geminiApiKey: '',
    geminiModel: 'gemini-2.5-flash',
    studyDays: [],
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...getDefaultProgress(),
      ...parsed,
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds
        : [],
      addedLessonSrsIds: Array.isArray(parsed.addedLessonSrsIds)
        ? parsed.addedLessonSrsIds
        : [],
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : [],
      lessonScores:
        parsed.lessonScores && typeof parsed.lessonScores === 'object'
          ? parsed.lessonScores
          : {},
      srsStates:
        parsed.srsStates && typeof parsed.srsStates === 'object'
          ? parsed.srsStates
          : {},
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordStudyToday(studyDays: string[]): string[] {
  const today = getTodayDateKey();
  if (studyDays.includes(today)) return studyDays;
  return [...studyDays, today].sort();
}

export function exportProgressJson(progress: UserProgress): string {
  // Exclude API key from exported backup for safety
  const safeCopy = {
    ...progress,
    geminiApiKey: '',
  };
  return JSON.stringify(safeCopy, null, 2);
}

export function parseImportedProgress(jsonText: string): UserProgress | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<UserProgress>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.completedLessonIds)) return null;
    return {
      ...getDefaultProgress(),
      ...parsed,
    };
  } catch {
    return null;
  }
}
