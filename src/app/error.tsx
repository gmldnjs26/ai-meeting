'use client';

import { Button } from '@/modules/_common/components/Button';
import { Notice } from '@/modules/_common/components/Notice';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Notice title="화면을 그리지 못했어요." detail="서버가 켜져 있는지 확인하세요.">
      <Button onClick={reset}>다시 시도</Button>
    </Notice>
  );
}
