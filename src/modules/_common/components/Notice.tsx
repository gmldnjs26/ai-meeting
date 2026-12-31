interface Props {
  title: string;
  detail: string;
  children?: React.ReactNode;
}

/** 화면 한가운데 안내 — 빈 화면 · 404 · 오류 */
export function Notice({ title, detail, children }: Props) {
  return (
    <div className="grid h-full min-h-40 flex-1 place-content-center justify-items-center gap-2 text-center text-label-secondary">
      <p>{title}</p>
      <p className="text-[13px]">{detail}</p>
      {children}
    </div>
  );
}
