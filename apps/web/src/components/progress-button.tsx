import type { ReactNode } from "react";

export function ProgressContent({
  idleLabel,
  busyLabel,
  busy,
}: {
  idleLabel: ReactNode;
  busyLabel: string;
  busy: boolean;
}) {
  return (
    <>
      <span className="btn-progress-labels">
        <span aria-hidden={busy} className={busy ? "invisible" : undefined}>
          {idleLabel}
        </span>
        <span aria-hidden={!busy} className={busy ? undefined : "invisible"}>
          {busyLabel}
        </span>
      </span>
      <span
        className={`btn-spinner${busy ? " btn-spinner--active" : ""}`}
        aria-hidden="true"
      />
    </>
  );
}
