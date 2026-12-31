export function ArgumentText({
  text,
  start,
  color,
}: {
  text: string;
  start?: number;
  color: string;
}) {
  if (start === undefined || text.length <= start) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark
        className={`bg-transparent font-bold underline decoration-2 underline-offset-4 ${color.replace("bg-", "decoration-")}`}
      >
        {text.slice(start)}
      </mark>
    </>
  );
}
