import type { Lesson, SrsCardTemplate } from '../types';
import { lessonsA1 } from './lessonsA1';
import { lessonsA2 } from './lessonsA2';
import { lessonsB1 } from './lessonsB1';
import { referenceTables } from './reference';

export const allLessons: Lesson[] = [...lessonsA1, ...lessonsA2, ...lessonsB1];

export const allBuiltInSrsCards: SrsCardTemplate[] = allLessons.flatMap(
  (lesson) => lesson.srsCards,
);

export function getLessonById(id: string): Lesson | undefined {
  return allLessons.find((l) => l.id === id);
}

export { lessonsA1, lessonsA2, lessonsB1, referenceTables };
