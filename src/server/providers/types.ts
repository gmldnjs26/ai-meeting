export interface ModelRequest {
  model: string;
  system: string;
  prompt: string;
  /** 답변의 JSON Schema */
  schema: object;
}

/** 답변은 `unknown`이다. 부르는 쪽이 zod로 파싱한다 */
export type CallModel = (request: ModelRequest) => Promise<unknown>;
