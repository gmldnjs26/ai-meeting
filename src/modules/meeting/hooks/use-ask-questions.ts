'use client';

import { useMutation } from '@tanstack/react-query';

import { postRoute } from '@/api/route-client';
import { type AskQuestions, questionListSchema } from '@/api/schema';

/** 회의를 시작하기 전에 결론을 바꿀 질문을 받는다. 물을 것이 없으면 빈 배열이다 */
export const useAskQuestions = () =>
  useMutation({
    mutationFn: async (input: AskQuestions) =>
      questionListSchema.parse(await postRoute('/api/questions', input)),
  });
