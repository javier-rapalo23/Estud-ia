export type OutputType = 'SUMMARY' | 'QUESTION_GUIDE' | 'EXAM';
export type QuestionType = 'multiple_choice' | 'true_false' | 'short_answer';
export type Difficulty = 'facil' | 'media' | 'dificil' | 'mixta';

export interface DocumentMeta {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  charCount: number;
  createdAt: string;
}

export interface StudySetListItem {
  id: string;
  title: string;
  createdAt: string;
  _count: { documents: number; outputs: number };
}

export interface Summary {
  title: string;
  overview: string;
  keyPoints: string[];
  sections: { heading: string; content: string }[];
  glossary: { term: string; definition: string }[];
}

export interface QuestionGuide {
  title: string;
  questions: { question: string; answer: string; topic: string; difficulty: string; source?: string }[];
}

export interface PublicExamQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options?: string[];
}

export interface PublicExam {
  title: string;
  instructions: string;
  questions: PublicExamQuestion[];
}

interface OutputBase {
  id: string;
  studySetId: string;
  createdAt: string;
}

export type Output =
  | (OutputBase & { type: 'SUMMARY'; content: Summary })
  | (OutputBase & { type: 'QUESTION_GUIDE'; content: QuestionGuide })
  | (OutputBase & { type: 'EXAM'; content: PublicExam });

export interface StudySet {
  id: string;
  title: string;
  createdAt: string;
  documents: DocumentMeta[];
  outputs: Output[];
}

export interface QuestionResult {
  id: string;
  correct: boolean;
  earned: number;
  points: number;
  given: unknown;
  expected: string;
  explanation: string;
  feedback?: string;
}

export interface ExamAttempt {
  id: string;
  score: number;
  maxScore: number;
  results: QuestionResult[];
}

export interface GenerateOptions {
  numQuestions?: number;
  difficulty?: Difficulty;
  questionTypes?: QuestionType[];
  length?: 'breve' | 'normal' | 'detallado';
  focus?: string;
}
