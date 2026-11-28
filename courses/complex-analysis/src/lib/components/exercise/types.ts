export interface ExerciseBase {
  id: string;
  title?: string;
  prompt?: string;
  hints?: string[];
  hint?: string;
  solution?: string;
  explain?: string;
}
