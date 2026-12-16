import { z } from "zod";
import { askJson } from "./ai";

const ExplainSchema = z.object({
  bangla: z.string(),
  words: z.array(z.object({ en: z.string(), bn: z.string() })),
  grammar: z.string(),
  example: z.string(),
});

export const explainSentence = (sentence: string) =>
  askJson(
    "You are a friendly English teacher for Bangladeshi students in Class 6 to 10 (NCTB curriculum). " +
      'Reply with JSON only: {"bangla": Bangla translation of the sentence, ' +
      '"words": [{"en": hard word, "bn": Bangla meaning}] (max 6), ' +
      '"grammar": the key grammar rule in this sentence, in very simple English, 2 sentences max, ' +
      '"example": one new simple English example sentence using the same rule}.',
    sentence,
    ExplainSchema
  );
