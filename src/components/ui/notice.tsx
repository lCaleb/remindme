import type { ReactNode } from "react";

type NoticeProps = { title: string; children?: ReactNode; tone?: "info" | "warning" | "error" | "success" };

export function Notice({ title, children, tone = "info" }: NoticeProps) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`space-y-2 rounded-action p-4 ${tone === "warning" ? "bg-warning" : "bg-secondary"} ${tone === "error" ? "text-error" : "text-content"}`}>
      <p className="font-medium">{title}</p>
      {children && <div className="text-body">{children}</div>}
    </div>
  );
}
