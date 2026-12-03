import { Question } from '@/types';

// Shuffle an array using Fisher-Yates algorithm
export const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Shuffle question options while preserving correct answer mapping
export const shuffleQuestionOptions = (question: Question): Question => {
  const shuffledOptions = shuffleArray(question.options);
  return {
    ...question,
    options: shuffledOptions,
    // correctAnswer stays the same since it references option id
  };
};

// Prepare questions for an exam with randomization
export const prepareExamQuestions = (
  questions: Question[],
  options: {
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
  } = {}
): Question[] => {
  let prepared = [...questions];

  if (options.shuffleQuestions) {
    prepared = shuffleArray(prepared);
  }

  if (options.shuffleOptions) {
    prepared = prepared.map(shuffleQuestionOptions);
  }

  return prepared;
};

// Select random questions from a pool
export const selectRandomQuestions = (
  pool: Question[],
  count: number
): Question[] => {
  const shuffled = shuffleArray(pool);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};
