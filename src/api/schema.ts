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
  note: 2000,
  /** 자료 전체를 합친 글자 수. 단계마다 모든 참가자에게 다시 보낸다 */
  materials: 100_000,
  picks: 3,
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

// ---------- 단계별 답변 ----------

export const ideaContentSchema = z.object({
  ideas: z.array(z.object({ title: z.string(), description: z.string() })),
});
export const critiqueContentSchema = z.object({
  critiques: z.array(
    z.object({ ideaId: z.string(), weakness: z.string(), improvement: z.string() }),
  ),
});
export const proposalContentSchema = z.object({
  proposals: z.array(
    z.object({
      ideaId: z.string(),
      proposal: z.string(),
      changed: z.string(),
      remainingConcern: z.string(),
    }),
  ),
});
export const planSchema = z.object({
  title: z.string(),
  summary: z.string(),
  reasons: z.array(z.string()),
  plan: z.array(z.string()),
  disagreements: z.array(z.object({ issue: z.string(), positions: z.array(z.string()) })),
  risks: z.array(z.string()),
  nextActions: z.array(z.string()),
});
export type Plan = z.infer<typeof planSchema>;

/** 모델이 답하는 단계. `pick`은 사용자 차례라 여기 없다 */
export const phaseSchema = z.enum(['ideate', 'critique', 'refine', 'summarize']);
export type Phase = z.infer<typeof phaseSchema>;

const messageBase = { author: z.string(), at: z.string() };
export const messageSchema = z.discriminatedUnion('phase', [
  z.object({ ...messageBase, phase: z.literal('ideate'), content: ideaContentSchema }),
  z.object({ ...messageBase, phase: z.literal('critique'), content: critiqueContentSchema }),
  z.object({ ...messageBase, phase: z.literal('refine'), content: proposalContentSchema }),
  z.object({ ...messageBase, phase: z.literal('summarize'), content: planSchema }),
]);
export type Message = z.infer<typeof messageSchema>;

// ---------- 회의 ----------

export const statusSchema = z.enum([...phaseSchema.options, 'pick', 'done', 'error']);
export type Status = z.infer<typeof statusSchema>;

export const ideaSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  author: z.string(),
});
export type Idea = z.infer<typeof ideaSchema>;

/** 디스크에 저장하는 전체. 자료 원문이 들어 있어 브라우저로 보내지 않는다 */
export const meetingSchema = z.object({
  id: z.string(),
  topic: z.string(),
  createdAt: z.string(),
  status: statusSchema,
  agents: z.array(memberSchema),
  materials: z.array(materialSchema),
  messages: z.array(messageSchema),
  ideas: z.array(ideaSchema),
  pick: z.object({ ideaIds: z.array(z.string()), note: z.string() }).optional(),
  result: planSchema.optional(),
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
  meetingSchema.pick({ id: true, topic: true, status: true, createdAt: true }),
);
export type MeetingSummary = z.infer<typeof meetingListSchema>[number];

// ---------- 요청 ----------

export const createMeetingSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(1, '주제를 입력하세요.')
    .max(LIMITS.topic, `주제는 ${LIMITS.topic}자까지예요.`),
  agents: agentListSchema
    .min(LIMITS.minAgents, `참가자가 ${LIMITS.minAgents}명 이상 있어야 해요.`)
    .refine((agents) => agents.every((a) => a.name !== ''), '모든 참가자의 이름을 입력하세요.')
    .refine(
      (agents) => new Set(agents.map((a) => a.name)).size === agents.length,
      '참가자 이름이 서로 달라야 해요.',
    ),
  materials: z
    .array(materialSchema)
    .refine(
      (files) => files.reduce((sum, f) => sum + f.text.length, 0) <= LIMITS.materials,
      `자료는 모두 합쳐 ${LIMITS.materials.toLocaleString('ko')}자까지예요.`,
    ),
});
export type CreateMeeting = z.infer<typeof createMeetingSchema>;

export const pickSchema = z.object({
  ideaIds: z
    .array(z.string())
    .min(1, `아이디어를 1~${LIMITS.picks}개 고르세요.`)
    .max(LIMITS.picks, `아이디어를 1~${LIMITS.picks}개 고르세요.`),
  note: z.string().trim().max(LIMITS.note, `방향은 ${LIMITS.note}자까지예요.`),
});
export type PickInput = z.infer<typeof pickSchema>;

export const errorSchema = z.object({ error: z.string() });
