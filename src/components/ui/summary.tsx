import type { ReactNode } from "react";

export function Summary({ label, items, layout = "rows" }: { label: string; items: { label: string; value: ReactNode }[]; layout?: "rows" | "columns" }) {
  return (
    <dl aria-label={label} className={layout === "columns" ? "grid grid-cols-2 gap-4 border-t border-line pt-4" : "divide-y divide-line"}>
      {items.map((item) => (
        <div key={item.label} className={layout === "columns" ? "min-w-0 space-y-1" : "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"}>
          <dt className={`text-subtle ${layout === "columns" ? "text-caption" : ""}`}>{item.label}</dt>
          <dd className="m-0 font-amount font-medium tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
