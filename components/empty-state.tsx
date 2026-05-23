import type { ReactNode } from "react";

export function EmptyState({
  title,
  body,
  action
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-mist bg-white p-5 text-center">
      <h2 className="text-base font-semibold">{title}</h2>
      {body ? <p className="mt-2 text-sm leading-6 text-ink/60">{body}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
