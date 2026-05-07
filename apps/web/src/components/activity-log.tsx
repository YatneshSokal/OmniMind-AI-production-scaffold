import { CheckCircle2, CircleDashed, XCircle } from "lucide-react";

type Event = {
  id?: string;
  eventType: string;
  payload?: unknown;
  createdAt?: string;
};

export function ActivityLog({ events }: { events: Event[] }) {
  return (
    <section className="min-h-0 border-l border-stone-200 bg-white">
      <div className="flex h-12 items-center border-b border-stone-200 px-4">
        <h2 className="text-sm font-semibold">Agent Activity</h2>
      </div>
      <div className="h-[calc(100vh-9rem)] overflow-auto p-4">
        <div className="space-y-3">
          {events.map((event, index) => {
            const Icon = event.eventType.includes("failed") ? XCircle : event.eventType.includes("completed") ? CheckCircle2 : CircleDashed;
            return (
              <div key={event.id ?? index} className="grid grid-cols-[1.25rem_1fr] gap-3 text-sm">
                <Icon className="mt-0.5 h-4 w-4 text-moss" />
                <div>
                  <div className="font-medium">{event.eventType}</div>
                  <div className="mt-1 break-words text-xs text-stone-500">{event.createdAt ? new Date(event.createdAt).toLocaleString() : "live event"}</div>
                </div>
              </div>
            );
          })}
          {events.length === 0 ? <p className="text-sm text-stone-500">No activity yet.</p> : null}
        </div>
      </div>
    </section>
  );
}
