import type { Agent, Provider } from '@/api/schema';
import { Select } from '@/modules/_common/components/Field';

type Choice = Pick<Agent, 'provider' | 'model'>;

interface Props {
  providers: readonly Provider[];
  value: Choice;
  onChange: (choice: Choice) => void;
}

const keyOf = ({ provider, model }: Choice) => `${provider} ${model}`;

export function ModelSelect({ providers, value, onChange }: Props) {
  const choices = providers.flatMap((p) => p.models.map((model) => ({ provider: p.id, model })));
  return (
    <Select
      value={keyOf(value)}
      onChange={(event) => {
        const choice = choices.find((c) => keyOf(c) === event.target.value);
        if (choice !== undefined) onChange(choice);
      }}
    >
      {providers.map((p) => (
        <optgroup
          key={p.id}
          disabled={!p.available}
          label={p.available ? p.name : `${p.name} (OPENROUTER_API_KEY 필요)`}
        >
          {p.models.map((model) => (
            <option key={model} value={keyOf({ provider: p.id, model })}>
              {p.name} · {model.replace('meta/', '')}
            </option>
          ))}
        </optgroup>
      ))}
    </Select>
  );
}
