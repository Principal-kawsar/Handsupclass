export type AnswerOption = 'A' | 'B' | 'C' | 'D';

export const ANSWER_OPTIONS: AnswerOption[] = ['A', 'B', 'C', 'D'];

export interface Student {
  id: string;
  cardNumber: number; // 1..40
  name: string;
}

export interface ClassRoster {
  id: string;
  name: string;
  subject?: string;
  students: Student[];
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  prompt: string;
  options: Record<AnswerOption, string>;
  correctAnswer: AnswerOption;
  topic?: string;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  topic?: string;
  classTag?: string;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
}

export interface RecordedResponse {
  cardNumber: number;
  answer: AnswerOption;
  scannedAt: string;
  source: 'camera' | 'manual' | 'photo' | 'simulator';
}

// Responses keyed by quizId -> classId -> questionId -> cardNumber -> RecordedResponse
export type ResponseStore = Record<
  string,
  Record<string, Record<string, Record<number, RecordedResponse>>>
>;

export type ActiveTab = 'quizzes' | 'classes' | 'cards' | 'scan' | 'reports';

export interface AppState {
  classes: ClassRoster[];
  quizzes: Quiz[];
  responses: ResponseStore;
  activeClassId: string | null;
  activeQuizId: string | null;
  activeQuestionIndex: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface DetectedMarker {
  cardNumber: number; // 1..40
  answer: AnswerOption; // letter pointing UP in the camera frame
  corners: [Point2D, Point2D, Point2D, Point2D]; // clockwise in image coordinates
  topEdgeIndex: number; // index into corners indicating the edge pointing UP
  rotationDeg: number; // 0, 90, 180, 270 clockwise rotation of card
  hammingDistance: number; // 0 = exact, 1 = 1-bit corrected
  edgeLabels: [AnswerOption, AnswerOption, AnswerOption, AnswerOption];
}
