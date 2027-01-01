import type { Usage } from '@/api/schema';

export interface ModelRequest {
  model: string;
  system: string;
  prompt: string;
  /** 답변의 JSON Schema */
  schema: object;
  /** 웹 검색을 허용한다. Claude만 할 수 있다 */
  search?: boolean;
}

export interface ModelReply {
  /** 부르는 쪽이 zod로 파싱한다 */
  answer: unknown;
  usage: Pick<Usage, 'inputTokens' | 'outputTokens' | 'costUsd'>;
}

export type CallModel = (request: ModelRequest) => Promise<ModelReply>;
