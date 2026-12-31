import type { Material } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';

interface Props {
  files: readonly Material[];
  onRemove: (file: Material) => void;
}

export function FileList({ files, onRemove }: Props) {
  if (files.length === 0) return null;
  return (
    <ul className="mt-2 grid gap-2">
      {files.map((file, index) => (
        <li
          key={index}
          className="flex items-center gap-2 rounded-lg border border-separator py-1 pr-1 pl-3"
        >
          <span className="mr-auto min-w-0">{file.name}</span>
          <span className="shrink-0 text-[13px] text-label-secondary">
            {file.text.length.toLocaleString('ko')}자
          </span>
          <Button
            aria-label={`${file.name} 빼기`}
            className="min-h-8 shrink-0 rounded-[5px] px-2.5 text-sm"
            onClick={() => onRemove(file)}
          >
            빼기
          </Button>
        </li>
      ))}
    </ul>
  );
}
