export interface OMRConfig {
  numberOfQuestions: number;
  optionsPerQuestion: number;
  optionLabels: string[]; // e.g., ['A', 'B', 'C', 'D']
}

export interface AnswerKey {
  [questionNumber: number]: string; // e.g., {1: 'A', 2: 'C'}
}

export interface StudentOMRFile {
  id: string; // Unique ID, e.g., filename
  file: File;
  base64: string;
}

export interface ParsedStudentAnswer {
  question: number;
  answer: string;
}

export interface OMRResult {
  studentId: string;
  filename: string;
  parsedAnswers: ParsedStudentAnswer[];
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  error?: string; // Optional field to store an error message if processing fails
}