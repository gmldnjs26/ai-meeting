import { LIMITS, type Question } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';
import { TextInput } from '@/modules/_common/components/Field';
import { Hint } from '@/modules/_common/components/Text';

interface Props {
  questions: readonly Question[];
  /** 질문과 같은 순서. 답하지 않았으면 빈 문자열이다 */
  answers: readonly string[];
  onChange: (index: number, answer: string) => void;
}

/** 시작하기 전의 질문. 보기를 누르면 입력 칸에 들어가고 고쳐 쓸 수 있다 */
export function QuestionFields({ questions, answers, onChange }: Props) {
  return (
    <section className="grid gap-4 border-t border-separator pt-4">
      <div>
        <h3 className="font-bold">시작하기 전에 확인할게요</h3>
        <Hint>답에 따라 결론이 달라져요. 비워 두면 참가자들이 알아서 정해요.</Hint>
      </div>
      {questions.map(({ question, options }, index) => (
        <fieldset key={question} className="grid gap-2">
          <legend className="mb-2 text-pretty">{question}</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((option) => (
              <Button
                key={option}
                aria-pressed={answers[index] === option}
                className="py-1.5 text-left aria-pressed:border-accent aria-pressed:bg-accent/18"
                onClick={() => onChange(index, answers[index] === option ? '' : option)}
              >
                {option}
              </Button>
            ))}
          </div>
          <TextInput
            aria-label={`${question} 직접 쓰기`}
            placeholder="직접 쓰기"
            maxLength={LIMITS.say}
            value={answers[index] ?? ''}
            onChange={(event) => onChange(index, event.target.value)}
          />
        </fieldset>
      ))}
    </section>
  );
}
