/** Small horizontal bars with the value written beside each. Text is already translated. */
export function Bars({
  items,
}: {
  items: { id: string; label: string; value: number; display: string }[];
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="grid gap-4">
      {items.map((item) => (
        <li key={item.id}>
          <p className="mb-1.5 flex justify-between gap-4">
            <span>{item.label}</span>
            <span className="font-semibold tabular-nums">{item.display}</span>
          </p>
          {item.value > 0 && (
            <div
              aria-hidden
              className="h-3 min-w-1 rounded-sm bg-petal-ink"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
