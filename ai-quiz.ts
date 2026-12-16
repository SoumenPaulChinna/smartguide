import { z } from "zod";
import { askJson } from "./ai";

const QuizSchema = z.object({
  questions: z.array(z.object({
    question: z.string(),
    options: z.array(z.string()).length(4),
    answer: z.number().int().min(0).max(3),
    explanation: z.string(),
    topic: z.string(),
  })).min(1),
});

export const makeQuiz = async (text: string, count: number) =>
  (await askJson(
    "You write short multiple-choice quizzes for Bangladeshi students in Class 6 to 10. " +
      `Use only the given text. Write exactly ${count} questions mixing comprehension, vocabulary and grammar. ` +
      'Reply with JSON only: {"questions": [{"question": string, "options": [4 strings], ' +
      '"answer": index 0-3 of the correct option, "explanation": one short sentence, ' +
      '"topic": a grammar or skill tag such as "Present tense", "Vocabulary" or "Comprehension"}]}.',
    text,
    QuizSchema
  )).questions;
