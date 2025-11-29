export enum AppView {
  DASHBOARD = 'DASHBOARD',
  ASSESSMENT = 'ASSESSMENT',
  VOCABULARY = 'VOCABULARY',
  GRAMMAR = 'GRAMMAR',
  LIVE_TUTOR = 'LIVE_TUTOR',
}

export interface WordCard {
  word: string;
  pronunciation: string;
  definition: string;
  exampleSentence: string;
  translation: string;
}

export enum Difficulty {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface LearningPlan {
  level: Difficulty;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendedPath: Array<{
    week: string;
    focus: string;
    activities: string[];
  }>;
}

export interface PracticeFeedback {
  isCorrect: boolean;
  correctedSentence: string;
  feedback: string;
}

export interface DetailedCorrection {
  original: string;
  improved: string;
  explanation: string;
}

export interface SessionReport {
  overallScore: number;
  vocabularyScore: number;
  grammarScore: number;
  fluencyScore: number;
  feedback: string;
  improvements: string[];
  corrections: DetailedCorrection[];
}

export interface ResourceSearchResult {
  title: string;
  uri: string;
  snippet: string;
  source: string;
}

export interface ShadowingFeedback {
  pronunciationScore: number;
  fluencyScore: number;
  accuracyScore: number;
  feedback: string;
  mispronouncedWords: string[];
}

export interface StudyAnnotation {
  text: string;
  type: 'vocabulary' | 'grammar';
  explanation: string;
  translation: string;
}

export interface StudyMaterial {
  title: string;
  content: string;
  difficulty: Difficulty;
  annotations: StudyAnnotation[];
}
