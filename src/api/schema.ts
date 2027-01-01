import { z } from 'zod';

/**
 * 화면과 서버가 주고받는 형태. **여기가 유일한 타입 출처다** — `z.infer`로 얻고 `as`로 받지 않는다.
 * 모델의 답변도 같은 스키마로 요청하고(`z.toJSONSchema`) 같은 스키마로 파싱한다.
 */

export const LIMITS = {
  minAgents: 2,
  maxAgents: 5,
  name: 30,
  prompt: 4000,
  topic: 4000,
  say: 2000,
  /** 시작하기 전에 묻는 질문의 수 */
  questions: 3,
  /** 채점하는 후보의 수 */
  candidates: 8,
  /** 한 번에 웹에서 확인하는 주장의 수 */
  claims: 5,
  /** 자료 전체를 합친 글자 수. 단계마다 모든 참가자에게 다시 보낸다 */
  materials: 100_000,
} as const;

export const providerIdSchema = z.enum(['claude', 'gemini', 'muse']);
export type ProviderId = z.infer<typeof providerIdSchema>;

export const providerSchema = z.object({
  id: providerIdSchema,
  name: z.string(),
  models: z.array(z.string()),
  /** false면 API 키가 없다 */
  available: z.boolean(),
});
export type Provider = z.infer<typeof providerSchema>;

// ---------- 참가자 ----------

export const agentSchema = z.object({
  name: z.string().trim().max(LIMITS.name, `이름은 ${LIMITS.name}자까지예요.`),
  provider: providerIdSchema,
  model: z.string(),
  prompt: z.string().trim().max(LIMITS.prompt, `시스템 프롬프트는 ${LIMITS.prompt}자까지예요.`),
});
export type Agent = z.infer<typeof agentSchema>;

/** 저장용. 입력하는 도중에도 저장하므로 빈 이름을 허용한다 */
export const agentListSchema = z
  .array(agentSchema)
  .max(LIMITS.maxAgents, `참가자는 ${LIMITS.maxAgents}명까지예요.`);

/** 회의에 들어온 참가자. `id`가 발언의 `author`다 */
export const memberSchema = agentSchema.extend({ id: z.string() });
export type Member = z.infer<typeof memberSchema>;

// ---------- 자료 ----------

export const materialSchema = z.object({ name: z.string(), text: z.string() });
export type Material = z.infer<typeof materialSchema>;

// ---------- 기획안 ----------

/** 무엇을 믿고 하는 말인가. `confirmed`는 웹에서 확인했다는 뜻이고 출처가 있을 때만 남긴다 */
export const basisSchema = z.enum(['confirmed', 'material', 'estimate', 'assumption', 'judgment']);
export type Basis = z.infer<typeof basisSchema>;

/** 근거를 밝힌 한 문장. 근거를 표시하기 전의 회의는 `basis`가 null이다 */
export const groundedSchema = z.object({
  text: z.string(),
  basis: basisSchema.nullable(),
  /** 웹에서 확인했으면 그 사실의 id, 아니면 빈 문자열 */
  factId: z.string(),
});
export type Grounded = z.infer<typeof groundedSchema>;

export const outcomeSchema = z.enum(['picked', 'runnerUp', 'dropped']);

export const planSchema = z.object({
  /** `none`이면 추천할 안이 없다는 결론이다 */
  verdict: z.enum(['adopt', 'none']),
  title: z.string(),
  summary: z.string(),
  /** 짧은 결론에 담지 못한 설명 */
  details: z.string(),
  /** 기록하기 전의 회의는 null */
  confidence: z.enum(['high', 'medium', 'low']).nullable(),
  /** 결론의 가장 큰 약점 */
  weakness: z.string(),
  candidates: z.array(z.object({ id: z.string(), outcome: outcomeSchema, reason: z.string() })),
  reasons: z.array(groundedSchema),
  plan: z.array(z.string()),
  disagreements: z.array(z.object({ issue: z.string(), positions: z.array(z.string()) })),
  risks: z.array(groundedSchema),
  nextActions: z.array(z.string()),
});
export type Plan = z.infer<typeof planSchema>;

// ---------- 시작하기 전의 질문 ----------

export const questionSchema = z.object({ question: z.string(), options: z.array(z.string()) });
export const questionListSchema = z.array(questionSchema);
export type Question = z.infer<typeof questionSchema>;

export const answerSchema = z.object({
  question: z.string(),
  answer: z.string().trim().max(LIMITS.say, `답은 ${LIMITS.say}자까지예요.`),
});
export type Answer = z.infer<typeof answerSchema>;

// ---------- 후보와 채점 ----------

const ideaSchema = z.object({ title: z.string(), description: z.string() });

/** 참가자가 서로의 답을 보지 않고 낸 후보 */
export const proposalSchema = z.object({ author: z.string(), ideas: z.array(ideaSchema) });

export const candidateSchema = ideaSchema.extend({ id: z.string() });
export type Candidate = z.infer<typeof candidateSchema>;

/** 참가자 한 명이 후보 하나에 준 점수. 1~5점이다 */
export const scoreSchema = z.object({
  author: z.string(),
  candidateId: z.string(),
  score: z.number(),
  reason: z.string(),
});
export type Score = z.infer<typeof scoreSchema>;

// ---------- 사실 확인 ----------

/** 토론에서 나온 주장을 웹에서 확인한 결과 */
export const factSchema = z.object({
  id: z.string(),
  claim: z.string(),
  verdict: z.enum(['confirmed', 'wrong', 'unknown']),
  finding: z.string(),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
});
export type Fact = z.infer<typeof factSchema>;

// ---------- 토론 ----------

export const HOST_ID = 'host';
export const USER_ID = 'user';
export const SUMMARIZER_ID = 'summarizer';
/** 웹에서 사실을 확인하는 모델 */
export const CHECKER_ID = 'checker';
/** 끝난 회의를 두고 사용자와 이야기하는 모델 */
export const ADVISOR_ID = 'advisor';

/** 상대의 말에 어떻게 답하는가. `state`는 답하는 상대 없이 주장하는 것이다 */
export const stanceSchema = z.enum(['agree', 'partial', 'rebut', 'ask', 'state']);

/**
 * 발언 하나. 채팅의 말풍선 하나다.
 * `host`는 쟁점을 여닫는 사회자, `check`는 웹에서 확인한 결과, `closing`은 토론이 끝난 뒤 참가자의 마지막 입장이다.
 */
export const turnSchema = z.object({
  id: z.string(),
  kind: z.enum(['host', 'say', 'user', 'check', 'closing']),
  author: z.string(),
  at: z.string(),
  text: z.string(),
  /** 어느 발언에 답하는가 */
  replyTo: z.string().nullable(),
  /** 다음에 말할 사람으로 지목한 참가자의 id */
  askTo: z.string().nullable(),
  /** 사회자가 새로 연 쟁점 */
  issue: z.string().nullable(),
  /** 사회자가 직전 쟁점에 내린 결론 */
  settled: z.string().nullable(),
  /** 이 발언을 쓸 때 읽은 발언 수. 그 뒤에 온 사용자의 말은 아직 아무도 못 읽었다 */
  seen: z.number(),
  /** 함께 손을 들었지만 발언권을 얻지 못한 참가자의 id */
  alsoRaised: z.array(z.string()).default([]),
  /** 옛 회의와 참가자가 아닌 사람의 발언은 null */
  stance: stanceSchema.nullable().default(null),
  /** 마지막 입장에서 생각이 바뀌었는지와 누구 때문인지 */
  changed: z.boolean().nullable().default(null),
  changedBy: z.string().nullable().default(null),
  /** `check`일 때 확인한 사실 */
  facts: z.array(factSchema).default([]),
});
export type Turn = z.infer<typeof turnSchema>;

/** AI가 스스로 진행하는 단계 */
export const phaseSchema = z.enum(['candidates', 'debate', 'check', 'closing', 'summarize']);
export type Phase = z.infer<typeof phaseSchema>;

// ---------- 첫 방식의 회의 (읽기 전용) ----------

/** 토론 방식 이전의 기록. 새로 만들지 않고 지난 회의를 보여 줄 때만 쓴다 */
const legacyBase = { author: z.string(), at: z.string() };
export const legacyMessageSchema = z.discriminatedUnion('phase', [
  z.object({
    ...legacyBase,
    phase: z.literal('ideate'),
    content: z.object({
      ideas: z.array(z.object({ title: z.string(), description: z.string() })),
    }),
  }),
  z.object({
    ...legacyBase,
    phase: z.literal('critique'),
    content: z.object({
      critiques: z.array(
        z.object({ ideaId: z.string(), weakness: z.string(), improvement: z.string() }),
      ),
    }),
  }),
  z.object({
    ...legacyBase,
    phase: z.literal('refine'),
    content: z.object({
      proposals: z.array(
        z.object({
          ideaId: z.string(),
          proposal: z.string(),
          changed: z.string(),
          remainingConcern: z.string(),
        }),
      ),
    }),
  }),
  z.object({ ...legacyBase, phase: z.literal('summarize'), content: planSchema }),
]);
export type LegacyMessage = z.infer<typeof legacyMessageSchema>;

export const legacyIdeaSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  author: z.string(),
});

// ---------- 회의가 끝난 뒤의 상의 ----------

export const chatMessageSchema = z.object({
  id: z.string(),
  author: z.enum([USER_ID, ADVISOR_ID]),
  text: z.string(),
  at: z.string(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

// ---------- 비용 ----------

/** 모델을 한 번 부를 때 쓴 양 */
export const usageSchema = z.object({
  /** 참가자의 id, `host`, `checker`, `summarizer` 또는 `advisor` */
  author: z.string(),
  provider: providerIdSchema,
  model: z.string(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  /** 공개 API 단가로 계산한 달러. 단가를 모르면 null */
  costUsd: z.number().nullable(),
});
export type Usage = z.infer<typeof usageSchema>;

// ---------- 회의 ----------

export const statusSchema = z.enum([...phaseSchema.options, 'paused', 'done', 'error']);
export type Status = z.infer<typeof statusSchema>;

/** 디스크에 저장하는 전체. 자료 원문이 들어 있어 브라우저로 보내지 않는다 */
export const meetingSchema = z.object({
  id: z.string(),
  topic: z.string(),
  createdAt: z.string(),
  status: statusSchema,
  agents: z.array(memberSchema),
  materials: z.array(materialSchema),
  /** 시작하기 전에 사용자가 답한 것 */
  answers: z.array(answerSchema).default([]),
  proposals: z.array(proposalSchema).default([]),
  /** 채점하기 전의 회의는 비어 있다 */
  candidates: z.array(candidateSchema).default([]),
  scores: z.array(scoreSchema).default([]),
  turns: z.array(turnSchema).default([]),
  /** 비용을 기록하기 전의 회의는 비어 있다 */
  usage: z.array(usageSchema).default([]),
  /** 지금 답을 쓰고 있는 사람의 id */
  speaking: z.array(z.string()).default([]),
  /** 발언권을 정하는 중일 때 지금까지 손을 든 사람의 id */
  raising: z.array(z.string()).nullable().default(null),
  /** 사용자가 토론을 끝내고 정리하라고 했다 */
  finishRequested: z.boolean().default(false),
  messages: z.array(legacyMessageSchema).default([]),
  ideas: z.array(legacyIdeaSchema).default([]),
  pick: z.object({ ideaIds: z.array(z.string()), note: z.string() }).optional(),
  result: planSchema.optional(),
  /** 기획안을 두고 나눈 대화 */
  chat: z.array(chatMessageSchema).default([]),
  /** 상의의 답을 쓰고 있다 */
  chatting: z.boolean().default(false),
  /** 마지막 질문에 답하지 못한 이유 */
  chatError: z.string().nullable().default(null),
  errors: z.array(z.string()),
  /** `status`가 `error`일 때 다시 시작할 단계 */
  failedPhase: phaseSchema.optional(),
});
export type Meeting = z.infer<typeof meetingSchema>;

/** 화면용. 자료는 이름과 길이만 */
export const meetingViewSchema = meetingSchema.extend({
  materials: z.array(z.object({ name: z.string(), length: z.number() })),
});
export type MeetingView = z.infer<typeof meetingViewSchema>;

export const meetingListSchema = z.array(
  meetingSchema
    .pick({ id: true, topic: true, status: true, createdAt: true })
    .extend({ title: z.string().nullable() }),
);
export type MeetingSummary = z.infer<typeof meetingListSchema>[number];

// ---------- 요청 ----------

const topicSchema = z
  .string()
  .trim()
  .min(1, '주제를 입력하세요.')
  .max(LIMITS.topic, `주제는 ${LIMITS.topic}자까지예요.`);
const newMaterialsSchema = z
  .array(materialSchema)
  .refine(
    (files) => files.reduce((sum, f) => sum + f.text.length, 0) <= LIMITS.materials,
    `자료는 모두 합쳐 ${LIMITS.materials.toLocaleString('ko')}자까지예요.`,
  );

export const askQuestionsSchema = z.object({ topic: topicSchema, materials: newMaterialsSchema });
export type AskQuestions = z.infer<typeof askQuestionsSchema>;

export const createMeetingSchema = askQuestionsSchema.extend({
  agents: agentListSchema
    .min(LIMITS.minAgents, `참가자가 ${LIMITS.minAgents}명 이상 있어야 해요.`)
    .refine((agents) => agents.every((a) => a.name !== ''), '모든 참가자의 이름을 입력하세요.')
    .refine(
      (agents) => new Set(agents.map((a) => a.name)).size === agents.length,
      '참가자 이름이 서로 달라야 해요.',
    ),
  answers: z.array(answerSchema).max(LIMITS.questions).default([]),
});
export type CreateMeeting = z.infer<typeof createMeetingSchema>;

export const saySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, '할 말을 입력하세요.')
    .max(LIMITS.say, `한 번에 ${LIMITS.say}자까지 보낼 수 있어요.`),
});

export const controlSchema = z.object({ action: z.enum(['pause', 'resume', 'finish']) });
export type ControlAction = z.infer<typeof controlSchema>['action'];

export const errorSchema = z.object({ error: z.string() });
