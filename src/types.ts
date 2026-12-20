export type CefrLevel = 'A1' | 'A2' | 'B1';

export type GrammarTag =
  | 'masc'
  | 'fem'
  | 'neut'
  | 'verb'
  | 'case'
  | 'pronoun'
  | 'general';

export interface TableRow {
  cells: string[];
  tag?: GrammarTag;
}

export interface ExampleItem {
  ro: string;
  sv: string;
  note?: string;
  tag?: GrammarTag;
}

export type LessonBlock =
  | {
      type: 'text';
      title?: string;
      paragraphs: string[];
    }
  | {
      type: 'swedish_bridge';
      title: string;
      body: string;
      pairs?: { sv: string; ro: string; note?: string }[];
    }
  | {
      type: 'duolingo_tip';
      title: string;
      body: string;
    }
  | {
      type: 'table';
      title: string;
      headers: string[];
      rows: TableRow[];
      caption?: string;
    }
  | {
      type: 'examples';
      title?: string;
      items: ExampleItem[];
    }
  | {
      type: 'rule';
      title: string;
      points: string[];
    };

export interface ChoiceOption {
  text: string;
  explanation: string;
}

export type Exercise =
  | {
      id: string;
      type: 'choice';
      prompt: string;
      context?: string;
      options: ChoiceOption[];
      correctIndex: number;
      summaryExplanation: string;
    }
  | {
      id: string;
      type: 'fill';
      prompt: string;
      sentenceBefore: string;
      sentenceAfter: string;
      hint?: string;
      acceptedAnswers: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'builder';
      promptSv: string;
      hint?: string;
      correctTokens: string[];
      distractors?: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'translate';
      promptSv: string;
      hint?: string;
      acceptedAnswers: string[];
      explanation: string;
      literalGloss?: string;
    };

export interface SrsCardTemplate {
  id: string;
  lessonId: string;
  level: CefrLevel;
  front: string;
  back: string;
  hint?: string;
  note: string;
  tag: GrammarTag;
  exampleRo?: string;
  exampleSv?: string;
}

export interface Lesson {
  id: string;
  number: number;
  level: CefrLevel;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  tags: GrammarTag[];
  summary: string;
  blocks: LessonBlock[];
  exercises: Exercise[];
  srsCards: SrsCardTemplate[];
}

export interface SrsCardState {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewIso: string;
  lastReviewedIso?: string;
  lapses: number;
}

export interface CustomSrsCard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  note: string;
  tag: GrammarTag;
  exampleRo?: string;
  exampleSv?: string;
  createdIso: string;
}

export interface LessonScore {
  best: number;
  total: number;
  lastCompletedIso: string;
}

export interface UserProgress {
  version: number;
  completedLessonIds: string[];
  lessonScores: Record<string, LessonScore>;
  srsStates: Record<string, SrsCardState>;
  addedLessonSrsIds: string[];
  customCards: CustomSrsCard[];
  geminiApiKey: string;
  geminiModel: string;
  studyDays: string[];
}

export interface ReferenceTable {
  id: string;
  title: string;
  category: 'Artiklar & Genus' | 'Kasus' | 'Verb' | 'Pronomen' | 'Uttal';
  description: string;
  headers: string[];
  rows: TableRow[];
  tip?: string;
}
