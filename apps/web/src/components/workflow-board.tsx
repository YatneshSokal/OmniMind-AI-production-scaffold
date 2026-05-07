import { Brain, FileText, Mic, Search, Sparkles, Video, Image as ImageIcon } from "lucide-react";
import type { ComponentType } from "react";
import { StatusPill } from "./status-pill";

const icons: Record<string, ComponentType<{ className?: string }>> = {
  VISION: ImageIcon,
  SPEECH: Mic,
  VIDEO: Video,
  CONTENT: FileText,
  RESEARCH: Search,
  SEO: Sparkles,
  MEMORY: Brain
};

type Task = {
  id: string;
  agentType: string;
  status: string;
};

export function WorkflowBoard({ tasks }: { tasks: Task[] }) {
  return (
    <section className="border-b border-stone-200 bg-white px-4 py-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Workflow</h2>
        <span className="text-xs text-stone-500">{tasks.length} agents</span>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
        {tasks.map((task) => {
          const Icon = icons[task.agentType] ?? Brain;
          return (
            <div key={task.id} className="rounded border border-stone-200 bg-paper p-3">
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-4 w-4 text-lake" />
                <StatusPill status={task.status} />
              </div>
              <div className="mt-3 text-sm font-semibold">{task.agentType.toLowerCase()}</div>
            </div>
          );
        })}
        {tasks.length === 0 ? <p className="col-span-full text-sm text-stone-500">Submit a prompt or upload to create an agent plan.</p> : null}
      </div>
    </section>
  );
}
