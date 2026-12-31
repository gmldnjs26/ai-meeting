import { z } from 'zod';

import { config } from '../config';
import { apiCost } from './pricing';
import { runCli } from './run-cli';
import type { CallModel } from './types';

const outputSchema = z.object({
  status: z.string(),
  error: z.unknown().optional(),
  response: z.unknown().optional(),
  structured_output: z.unknown().optional(),
  usage: z
    .object({
      total_tokens: z.number(),
      cache_read_tokens: z.number().default(0),
      /** 사고 토큰을 포함한다 */
      output_tokens: z.number(),
    })
    .optional(),
});

/** 로그인된 `agy`(Antigravity) CLI. 시스템 프롬프트 옵션이 없어 본문 앞에 붙인다 */
export const callGemini: CallModel = async ({ model, system, prompt, schema }) => {
  const text = `${system}\n\n도구나 파일을 쓰지 말고 요청한 JSON으로만 답한다.\n\n${prompt}`;
  const args = [`-p=${text}`, '--model', model, '--sandbox'];
  args.push('--print-timeout', `${config().timeoutSeconds}s`);
  args.push('--output-format', 'json', '--json-schema', JSON.stringify(schema));

  const output = outputSchema.parse(await runCli('agy', args));
  if (output.status !== 'SUCCESS' || !output.structured_output) {
    const detail = String(output.error ?? output.response ?? output.status);
    throw new Error(`Gemini 오류: ${detail.slice(0, 300)}`);
  }
  const { usage } = output;
  const outputTokens = usage?.output_tokens ?? 0;
  const inputTokens = (usage?.total_tokens ?? 0) - outputTokens;
  const tokens = {
    input: inputTokens,
    cached: usage?.cache_read_tokens ?? 0,
    output: outputTokens,
  };
  return {
    answer: output.structured_output,
    usage: { inputTokens, outputTokens, costUsd: usage ? apiCost(model, tokens) : null },
  };
};
