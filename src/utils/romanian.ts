export const ROMANIAN_DIACRITICS = ['ă', 'â', 'î', 'ș', 'ț'] as const;

/**
 * Normalizes Romanian cedilla variants (ş/ţ) to standard comma-below (ș/ț),
 * collapses whitespace, strips outer punctuation, and lowercases.
 */
export function normalizeRomanian(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ş/g, 'ș')
    .replace(/ţ/g, 'ț')
    .replace(/[.,!?;:"„”'’()]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Strips Romanian diacritics so we can give kind ("snäll") feedback
 * when the user types ASCII letters instead of ă, â, î, ș, ț.
 */
export function stripRomanianDiacritics(input: string): string {
  return normalizeRomanian(input)
    .replace(/[ăâ]/g, 'a')
    .replace(/î/g, 'i')
    .replace(/ș/g, 's')
    .replace(/ț/g, 't');
}

export type AnswerCheckStatus = 'exact' | 'diacritic_reminder' | 'incorrect';

export interface AnswerCheckResult {
  status: AnswerCheckStatus;
  matchedAnswer?: string;
  missingDiacritics?: string[];
}

const DIACRITIC_REGEX = /[ăâîșț]/g;

export function checkRomanianAnswer(
  userInput: string,
  acceptedAnswers: string[],
): AnswerCheckResult {
  const normUser = normalizeRomanian(userInput);
  if (!normUser) {
    return { status: 'incorrect' };
  }

  for (const answer of acceptedAnswers) {
    if (normUser === normalizeRomanian(answer)) {
      return { status: 'exact', matchedAnswer: answer };
    }
  }

  const strippedUser = stripRomanianDiacritics(userInput);
  for (const answer of acceptedAnswers) {
    if (strippedUser === stripRomanianDiacritics(answer)) {
      const normalizedAnswer = normalizeRomanian(answer);
      const found = Array.from(
        new Set(normalizedAnswer.match(DIACRITIC_REGEX) ?? []),
      );
      return {
        status: 'diacritic_reminder',
        matchedAnswer: answer,
        missingDiacritics: found,
      };
    }
  }

  return { status: 'incorrect' };
}

/**
 * Uses the browser's Web Speech API if a Romanian voice is available (optional helper).
 */
export function speakRomanian(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ro-RO';
    utterance.rate = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const roVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ro'));
    if (roVoice) {
      utterance.voice = roVoice;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
