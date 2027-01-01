import { z } from 'zod';

import {
  askQuestionsSchema,
  LIMITS,
  type Question,
  questionSchema,
  SUMMARIZER_ID,
} from '@/api/schema';

import { config } from '../config';
import { QUESTIONS_SYSTEM, questionsPrompt } from './prompts';
import { ask } from './steps';

const replySchema = z.object({ questions: z.array(questionSchema) });

/** 회의를 시작하기 전에, 답에 따라 결론이 달라질 것만 묻는다. 물을 것이 없으면 빈 배열이다 */
export async function askQuestions(input: unknown): Promise<Question[]> {
  const request = askQuestionsSchema.parse(input);
  const clerk = { id: SUMMARIZER_ID, name: '서기', ...config().summarizer };
  // 아직 회의가 없어서 이 호출의 비용은 어디에도 남지 않는다
  const { questions } = await ask(
    { usage: [] },
    clerk,
    QUESTIONS_SYSTEM,
    questionsPrompt(request),
    replySchema,
  );
  return questions.filter((q) => q.question.trim() !== '').slice(0, LIMITS.questions);
}
