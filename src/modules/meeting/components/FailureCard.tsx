'use client';

import { Button } from '@/modules/_common/components/Button';
import { Card } from '@/modules/_common/components/Panel';
import { ErrorText } from '@/modules/_common/components/Text';

import { useRetryMeeting } from '../hooks/use-meeting-actions';

interface Props {
  id: string;
  errors: readonly string[];
  canRetry: boolean;
}

export function FailureCard({ id, errors, canRetry }: Props) {
  const retry = useRetryMeeting(id);
  return (
    <Card className="mt-5 grid justify-items-start gap-4">
      <ErrorText>{errors.join('\n')}</ErrorText>
      <ErrorText>{retry.error?.message}</ErrorText>
      {canRetry && (
        <Button variant="primary" disabled={retry.isPending} onClick={() => retry.mutate()}>
          멈춘 곳부터 다시 시도
        </Button>
      )}
    </Card>
  );
}
