import type { SrsCardState } from '../types';

/**
 * Quality ratings mapped to SM-2:
 * 1 = Igen (glömde)
 * 3 = Svårt (klarade med ansträngning)
 * 4 = Bra (rätt efter kort betänketid)
 * 5 = Lätt (satt direkt)
 */
export type SrsRating = 1 | 3 | 4 | 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialSrsState(cardId: string, now = new Date()): SrsCardState {
  return {
    cardId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextReviewIso: now.toISOString(),
    lapses: 0,
  };
}

export function reviewSrsCard(
  state: SrsCardState,
  rating: SrsRating,
  now = new Date(),
): SrsCardState {
  let { repetitions, intervalDays, easeFactor, lapses } = state;

  if (rating < 3) {
    // Forgot -> reset repetitions, review again soon (same day / 10 min or next session)
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    const nextDate = new Date(now.getTime() + 10 * 60 * 1000);
    return {
      ...state,
      repetitions,
      intervalDays,
      easeFactor: Number(easeFactor.toFixed(2)),
      lapses,
      lastReviewedIso: now.toISOString(),
      nextReviewIso: nextDate.toISOString(),
    };
  }

  // SM-2 update
  if (repetitions === 0) {
    intervalDays = rating === 5 ? 3 : 1;
  } else if (repetitions === 1) {
    intervalDays = rating === 5 ? 7 : rating === 3 ? 3 : 5;
  } else {
    const modifier = rating === 3 ? 0.85 : rating === 5 ? 1.25 : 1;
    intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * modifier));
  }

  repetitions += 1;
  easeFactor =
    easeFactor + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02));
  easeFactor = Math.max(1.3, Number(easeFactor.toFixed(2)));

  const nextDate = new Date(now.getTime() + intervalDays * DAY_MS);

  return {
    ...state,
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    lastReviewedIso: now.toISOString(),
    nextReviewIso: nextDate.toISOString(),
  };
}

export function isCardDue(state: SrsCardState, now = new Date()): boolean {
  return new Date(state.nextReviewIso).getTime() <= now.getTime();
}

export function formatIntervalPreview(
  state: SrsCardState,
  rating: SrsRating,
): string {
  const next = reviewSrsCard(state, rating);
  if (next.intervalDays === 0) {
    return '10 min';
  }
  if (next.intervalDays === 1) {
    return '1 dag';
  }
  if (next.intervalDays < 30) {
    return `${next.intervalDays} dagar`;
  }
  const months = Math.round(next.intervalDays / 30);
  return months === 1 ? '1 mån' : `${months} mån`;
}
