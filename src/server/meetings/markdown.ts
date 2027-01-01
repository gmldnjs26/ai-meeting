import type { Basis, Grounded, Meeting, Member, Plan } from '@/api/schema';

const bullets = (items: string[]) => items.map((x) => `- ${x}`).join('\n') || '- 없음';
const label = ({ name, model }: Member) => (model === '' ? name : `${name} (${model})`);

const BASES: Record<Basis, string> = {
  confirmed: '확인됨',
  material: '자료',
  estimate: '추정',
  assumption: '가정',
  judgment: '의견',
};
const OUTCOMES = { picked: '추천', runnerUp: '다음 후보', dropped: '탈락' } as const;
const CONFIDENCE = { high: '높음', medium: '중간', low: '낮음' } as const;
const VERDICTS = { confirmed: '맞음', wrong: '틀림', unknown: '확인 못 함' } as const;
const grounded = (items: Grounded[]) =>
  bullets(items.map(({ text, basis }) => (basis === null ? text : `[${BASES[basis]}] ${text}`)));
/** 표의 칸을 깨는 글자를 바꾼다 */
const cell = (text: string) => text.replace(/\s*\n\s*/g, ' ').replaceAll('|', '\\|');

function candidateSection({ agents, candidates, scores }: Meeting, plan: Plan): string {
  if (candidates.length === 0) return '';
  const rows = candidates.map((c) => {
    const given = agents.map(
      (a) => scores.find((s) => s.author === a.id && s.candidateId === c.id)?.score ?? '-',
    );
    const verdict = plan.candidates.find((v) => v.id === c.id);
    const outcome = verdict === undefined ? '' : OUTCOMES[verdict.outcome];
    return `| ${[c.title, ...given.map(String), outcome, verdict?.reason ?? ''].map(cell).join(' | ')} |`;
  });
  const head = ['후보', ...agents.map((a) => a.name), '결과', '이유'].map(cell);
  return `## 후보 비교\n\n| ${head.join(' | ')} |\n|${head.map(() => ' --- |').join('')}\n${rows.join('\n')}\n\n`;
}

function factSection({ turns }: Meeting): string {
  const facts = turns.flatMap((t) => t.facts);
  if (facts.length === 0) return '';
  const lines = facts.map((f) => {
    const links = f.sources.map((s) => `<${s.url}>`).join(', ');
    return `[${VERDICTS[f.verdict]}] ${f.claim} → ${f.finding}${links === '' ? '' : ` (${links})`}`;
  });
  return `\n## 웹에서 확인한 사실\n\n${bullets(lines)}\n`;
}

export function toMarkdown(meeting: Meeting, plan: Plan): string {
  const { agents, materials, pick } = meeting;
  const picked = meeting.ideas.filter((idea) => pick?.ideaIds.includes(idea.id));
  const nameOf = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  // 첫 방식의 회의에만 있다
  const pickedSection =
    picked.length === 0
      ? ''
      : `## 고른 아이디어\n\n${bullets(picked.map((i) => `**${i.title}** (${nameOf(i.author)}): ${i.description}`))}\n\n`;
  const disagreements = plan.disagreements
    .map((d) => `### ${d.issue}\n\n${bullets(d.positions)}`)
    .join('\n\n');

  return `# ${plan.title}

- 주제: ${meeting.topic.replace(/\s*\n\s*/g, ' ')}
- 회의: ${meeting.createdAt.slice(0, 10)}
- 참가자: ${agents.map(label).join(', ')}${materials.length > 0 ? `\n- 자료: ${materials.map((m) => m.name).join(', ')}` : ''}

## 요약

${plan.summary}${plan.confidence === null ? '' : `\n\n- 확신: ${CONFIDENCE[plan.confidence]}`}${plan.weakness === '' ? '' : `\n- 가장 큰 약점: ${plan.weakness}`}${plan.details === '' ? '' : `\n\n${plan.details}`}

${candidateSection(meeting, plan)}${pickedSection}## 선정 이유

${grounded(plan.reasons)}

## 실행 계획

${plan.plan.map((x, i) => `${i + 1}. ${x}`).join('\n')}

## 갈린 의견

${disagreements || '- 없음'}

## 위험 요소

${grounded(plan.risks)}

## 다음 할 일

${plan.nextActions.map((x) => `- [ ] ${x}`).join('\n')}
${factSection(meeting)}`;
}

export function markdownFileName(meeting: Meeting, plan: Plan): string {
  return `${meeting.createdAt.slice(0, 10)} ${plan.title.replace(/[\\/:*?"<>|\n]/g, ' ')}.md`;
}
