import type { Plan } from '@/api/schema';

import { validScores } from './candidates';
import { toFact } from './check';
import { tidyPlan } from './plan';

const candidates = ['c1', 'c2', 'c3'].map((id) => ({ id, title: id, description: '' }));
const source = { title: '출처', url: 'https://example.com' };
const facts = [
  toFact('f1', '주장', { verdict: 'wrong', finding: '', sources: [source] }),
  toFact('f2', '주장', { verdict: 'confirmed', finding: '', sources: [] }),
];
const plan = (patch: Partial<Plan>): Plan => ({
  verdict: 'adopt',
  title: '',
  summary: '',
  details: '',
  confidence: 'medium',
  weakness: '',
  candidates: [],
  reasons: [],
  plan: [],
  disagreements: [],
  risks: [],
  nextActions: [],
  ...patch,
});
const tidy = (patch: Partial<Plan>) =>
  tidyPlan(plan(patch), { candidates, turns: [{ facts }] as never });

test('출처가 없거나 http가 아닌 주소뿐이면 확인하지 못한 것이다', () => {
  expect(facts.map((f) => f.verdict)).toEqual(['wrong', 'unknown']);
  const sources = [{ title: '', url: 'javascript:alert(1)' }];
  expect(toFact('f3', '', { verdict: 'confirmed', finding: '', sources })).toMatchObject({
    verdict: 'unknown',
    sources: [],
  });
});
test('가려진 사실이 뒷받침하지 않는 "확인됨"은 추정으로 내린다', () => {
  const confirmed = (factId: string) => ({ text: '', basis: 'confirmed' as const, factId });
  const { reasons } = tidy({ reasons: ['f1', 'f2', 'f9'].map(confirmed) });
  expect(reasons.map((r) => r.basis)).toEqual(['confirmed', 'estimate', 'estimate']);
});
test('빠뜨린 후보를 채우고 추천은 하나만 남긴다', () => {
  const picked = (id: string) => ({ id, outcome: 'picked' as const, reason: '이유' });
  const outcomes = (p: Plan) => p.candidates.map((c) => c.outcome);
  expect(outcomes(tidy({ candidates: [picked('c1'), picked('c2')] }))).toEqual([
    'picked',
    'runnerUp',
    'dropped',
  ]);
  expect(outcomes(tidy({ verdict: 'none', candidates: [picked('c1')] }))).not.toContain('picked');
});
test('점수는 있는 후보에만 1~5점으로 남긴다', () => {
  const given = [
    { id: 'c1', score: 9, reason: '' },
    { id: 'c1', score: 2, reason: '' },
    { id: 'c9', score: 3, reason: '' },
  ];
  expect(validScores(given, candidates, 'a1')).toEqual([
    { author: 'a1', candidateId: 'c1', score: 5, reason: '' },
  ]);
});
