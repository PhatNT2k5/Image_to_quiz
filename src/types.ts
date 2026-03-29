export interface Question {
  id: string;
  originalImage: string;
  questionText: string;
  options: {
    label: string;
    text: string;
  }[];
  correctAnswers?: string[];
}

export interface Exam {
  title: string;
  questions: Question[];
}
