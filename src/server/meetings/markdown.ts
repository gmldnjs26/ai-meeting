import type { Meeting, Member, Plan } from '@/api/schema';

const bullets = (items: string[]) => items.map((x) => `- ${x}`).join('\n') || '- 없음';
const label = ({ name, model }: Member) => (model === '' ? name : `${name} (${model})`);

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

${plan.summary}

${pickedSection}## 선정 이유

${bullets(plan.reasons)}

## 실행 계획

${plan.plan.map((x, i) => `${i + 1}. ${x}`).join('\n')}

## 갈린 의견

${disagreements || '- 없음'}

## 위험 요소

${bullets(plan.risks)}

## 다음 할 일

${plan.nextActions.map((x) => `- [ ] ${x}`).join('\n')}
`;
}

export function markdownFileName(meeting: Meeting, plan: Plan): string {
  return `${meeting.createdAt.slice(0, 10)} ${plan.title.replace(/[\\/:*?"<>|\n]/g, ' ')}.md`;
}
