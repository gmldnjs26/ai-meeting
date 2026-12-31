/** 회의를 연 사람이 끼어든 말. 채팅처럼 오른쪽에 둔다 */
export function UserTurn({ text }: { text: string }) {
  return (
    <article className="ml-auto max-w-[80%]">
      <h3 className="sr-only">나</h3>
      <p className="rounded-xl rounded-tr-sm bg-accent px-4 py-2.5 whitespace-pre-wrap text-on-accent">
        {text}
      </p>
    </article>
  );
}
