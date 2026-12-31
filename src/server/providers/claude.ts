import { z } from 'zod';

import { runCli } from './run-cli';
import type { CallModel } from './types';

const outputSchema = z.object({
  is_error: z.boolean().optional(),
  subtype: z.string().optional(),
  result: z.unknown().optional(),
  structured_output: z.unknown().optional(),
});

/** 로그인된 `claude` CLI. 도구 · 설정 · MCP를 모두 끄고 답변만 받는다 */
export const callClaude: CallModel = async ({ model, system, prompt, schema }) => {
  const args = ['-p', '--model', model, '--tools', '', '--setting-sources', ''];
  args.push('--strict-mcp-config', '--no-session-persistence', '--system-prompt', system);
  args.push('--output-format', 'json', '--json-schema', JSON.stringify(schema));

  const output = outputSchema.parse(await runCli('claude', args, prompt));
  if (output.is_error || !output.structured_output) {
    throw new Error(`Claude 오류: ${String(output.result ?? output.subtype).slice(0, 300)}`);
  }
  return output.structured_output;
};
