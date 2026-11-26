export interface Option {
  id: string;
  text: string;
}

export interface Question {
  id: number;
  type: 'single' | 'multi' | 'coding';
  prompt: string;
  text: string;
  options?: Option[];
  // Coding question specific fields
  inputSpec?: string;
  outputSpec?: string;
  examples?: { input: string; output: string }[];
  explanation?: string;
  starterCode?: string;
  language?: string;
}

export interface Section {
  id: string;
  name: string;
  questions: Question[];
}

export type AnswersMap = Record<number, string[]>;
export type RevisitFlags = Set<number>;
