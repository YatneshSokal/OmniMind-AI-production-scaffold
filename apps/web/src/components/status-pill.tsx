import clsx from "clsx";

const statusClass: Record<string, string> = {
  CREATED: "bg-stone-200 text-stone-800",
  QUEUED: "bg-gold/20 text-stone-900",
  RUNNING: "bg-lake/15 text-lake",
  SYNTHESIZING: "bg-coral/15 text-coral",
  COMPLETED: "bg-moss/15 text-moss",
  FAILED: "bg-red-100 text-red-700",
  CANCELLED: "bg-stone-200 text-stone-600"
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={clsx("inline-flex h-7 items-center rounded px-2 text-xs font-semibold", statusClass[status] ?? statusClass.CREATED)}>
      {status.toLowerCase()}
    </span>
  );
}
