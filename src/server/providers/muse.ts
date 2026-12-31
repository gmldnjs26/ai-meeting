import { z } from 'zod';

import { config } from '../config';
import type { CallModel } from './types';

const outputSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().min(1) }) })).min(1),
});

/** OpenRouter API. `OPENROUTER_API_KEY`가 있어야 한다 */
export const callMuse: CallModel = async ({ model, system, prompt, schema }) => {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'reply', strict: true, schema },
      },
    }),
    signal: AbortSignal.timeout(config().timeoutSeconds * 1000),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Muse 오류 (HTTP ${response.status}): ${body.slice(0, 300)}`);
  return JSON.parse(outputSchema.parse(JSON.parse(body)).choices[0].message.content);
};
