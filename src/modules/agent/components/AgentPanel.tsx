'use client';

import { useState } from 'react';

import { type Agent, LIMITS, type Provider } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';
import { Field, Select, TextArea, TextInput } from '@/modules/_common/components/Field';
import { Panel, PanelTitle } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

import { PRESETS } from '../consts/presets';
import { addAgent, applyPreset } from '../utils/list';
import { AgentTabs } from './AgentTabs';
import { ModelSelect } from './ModelSelect';

interface Props {
  providers: readonly Provider[];
  agents: readonly Agent[];
  onChange: (agents: Agent[]) => void;
  saveMessage: string;
}

export function AgentPanel({ providers, agents, onChange, saveMessage }: Props) {
  const [selectedIndex, setSelected] = useState(0);
  const selected = Math.min(selectedIndex, agents.length - 1);
  const agent = agents[selected];
  const update = (next: Agent) => onChange(agents.map((a, i) => (i === selected ? next : a)));

  return (
    <Panel>
      <PanelTitle>참가자 {agents.length}명</PanelTitle>
      <AgentTabs
        agents={agents}
        selected={selected}
        onSelect={setSelected}
        onAdd={() => {
          onChange(addAgent(agents, providers));
          setSelected(agents.length);
        }}
      />
      {agent !== undefined && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label="이름">
              <TextInput
                value={agent.name}
                maxLength={LIMITS.name}
                placeholder="예: 깐깐한 기획자"
                onChange={(event) => update({ ...agent, name: event.target.value })}
              />
            </Field>
            <Field label="모델">
              <ModelSelect
                providers={providers}
                value={agent}
                onChange={(choice) => update({ ...agent, ...choice })}
              />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="시스템 프롬프트">
              <TextArea
                rows={4}
                value={agent.prompt}
                maxLength={LIMITS.prompt}
                placeholder="예: 10년 차 서비스 기획자다. 숫자로 근거를 대고, 근거가 약하면 바로 지적한다."
                onChange={(event) => update({ ...agent, prompt: event.target.value })}
              />
            </Field>
          </div>
          <Hint className="mt-2">회의 규칙과 답변 형식은 자동으로 덧붙여요.</Hint>
        </>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <span role="status" className="mr-auto text-[13px] text-label-secondary">
          {saveMessage}
        </span>
        <Select
          aria-label="예시 프롬프트 넣기"
          className="w-auto"
          value=""
          onChange={(event) => update(applyPreset(agent, event.target.value))}
        >
          <option value="">예시 넣기</option>
          {PRESETS.map((preset) => (
            <option key={preset.name}>{preset.name}</option>
          ))}
        </Select>
        <Button
          disabled={agents.length <= LIMITS.minAgents}
          onClick={() => onChange(agents.filter((_, i) => i !== selected))}
        >
          이 참가자 빼기
        </Button>
      </div>
    </Panel>
  );
}
