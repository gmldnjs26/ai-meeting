import { z } from 'zod';

import { runCli } from './run-cli';
import type { CallModel } from './types';

const outputSchema = z.object({
  is_error: z.boolean().optional(),
  subtype: z.string().optional(),
  result: z.unknown().optional(),
  structured_output: z.unknown().optional(),
  total_cost_usd: z.number().nullable().catch(null),
  usage: z
    .object({
      input_tokens: z.number(),
      cache_creation_input_tokens: z.number().default(0),
      cache_read_input_tokens: z.number().default(0),
      output_tokens: z.number(),
    })
    .optional(),
});

/**
 * 로그인된 `claude` CLI. 도구 · 설정 · MCP를 모두 끄고 답변만 받는다.
 * 검색할 때도 WebSearch만 켠다. WebFetch는 웹페이지에 숨은 지시로 이 컴퓨터의 주소를 읽게 될 수 있다.
 */
export const callClaude: CallModel = async ({ model, system, prompt, schema, search = false }) => {
  const args = ['-p', '--model', model, '--tools', search ? 'WebSearch' : ''];
  if (search) args.push('--allowedTools', 'WebSearch');
  args.push('--setting-sources', '');
  args.push('--strict-mcp-config', '--no-session-persistence', '--system-prompt', system);
  args.push('--output-format', 'json', '--json-schema', JSON.stringify(schema));

  const output = outputSchema.parse(await runCli('claude', args, prompt));
  if (output.is_error || !output.structured_output) {
    throw new Error(`Claude 오류: ${String(output.result ?? output.subtype).slice(0, 300)}`);
  }
  const { usage } = output;
  return {
    answer: output.structured_output,
    usage: {
      inputTokens:
        (usage?.input_tokens ?? 0) +
        (usage?.cache_creation_input_tokens ?? 0) +
        (usage?.cache_read_input_tokens ?? 0),
      outputTokens: usage?.output_tokens ?? 0,
      // CLI가 공개 API 단가로 계산해 준다
      costUsd: output.total_cost_usd,
    },
  };
};
