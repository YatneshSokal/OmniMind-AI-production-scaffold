"use client";

import { useEffect, useMemo, useState } from "react";
import { Bot, Brain, FileUp, KeyRound, Loader2, Send, UploadCloud } from "lucide-react";
import { io } from "socket.io-client";
import { ActivityLog } from "../components/activity-log";
import { WorkflowBoard } from "../components/workflow-board";
import { API_URL, api, uploadFile } from "../lib/api";

type Workflow = {
  id: string;
  title: string;
  status: string;
  tasks: { id: string; agentType: string; status: string }[];
  events?: { id: string; eventType: string; createdAt: string; payload: unknown }[];
  outputs?: { id: string; content: string; outputType: string }[];
};

export default function Dashboard() {
  const [email, setEmail] = useState("demo@omnimind.ai");
  const [password, setPassword] = useState("omnimind-demo");
  const [prompt, setPrompt] = useState("Analyze this input, retrieve relevant memory, and create LinkedIn and blog outputs with SEO recommendations.");
  const [token, setToken] = useState<string | null>(null);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [activeWorkflow, setActiveWorkflow] = useState<Workflow | null>(null);
  const [events, setEvents] = useState<{ eventType: string; createdAt?: string; payload?: unknown }[]>([]);
  const [memoryQuery, setMemoryQuery] = useState("");
  const [memoryResults, setMemoryResults] = useState<{ content: string; score?: number }[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const socketUrl = useMemo(() => API_URL.replace(/\/api$/, ""), []);

  async function authenticate(mode: "login" | "register") {
    const result = await api<{ token: string }>(`/auth/${mode}`, {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    window.localStorage.setItem("omnimind.token", result.token);
    setToken(result.token);
  }

  async function refreshWorkflows() {
    const result = await api<{ workflows: Workflow[] }>("/workflows");
    setWorkflows(result.workflows);
    setActiveWorkflow((current) => result.workflows.find((workflow) => workflow.id === current?.id) ?? result.workflows[0] ?? null);
  }

  async function submitWorkflow() {
    setLoading(true);
    try {
      const uploadIds: string[] = [];
      if (selectedFile) {
        const result = await uploadFile<{ upload: { id: string } }>(selectedFile);
        uploadIds.push(result.upload.id);
      }
      const result = await api<{ workflow: Workflow }>("/chat", {
        method: "POST",
        body: JSON.stringify({ prompt, uploadIds, targetOutputs: ["blog", "linkedin", "seo"] })
      });
      setActiveWorkflow(result.workflow);
      setWorkflows((current) => [result.workflow, ...current]);
      setEvents([{ eventType: "workflow.created", createdAt: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  }

  async function searchMemory() {
    const result = await api<{ results: { content: string; score: number }[] }>("/memory/search", {
      method: "POST",
      body: JSON.stringify({ query: memoryQuery || prompt, limit: 5 })
    });
    setMemoryResults(result.results);
  }

  useEffect(() => {
    const existing = window.localStorage.getItem("omnimind.token");
    if (existing) setToken(existing);
  }, []);

  useEffect(() => {
    if (!token) return;
    refreshWorkflows().catch(() => undefined);
  }, [token]);

  useEffect(() => {
    if (!activeWorkflow) return;
    const socket = io(`${socketUrl}/omnimind`, { path: "/ws" });
    socket.emit("workflow.join", { workflowId: activeWorkflow.id });
    const eventNames = ["workflow.planned", "agent.started", "agent.completed", "agent.failed", "workflow.completed", "workflow.failed"];
    for (const eventName of eventNames) {
      socket.on(eventName, (payload) => {
        setEvents((current) => [{ eventType: eventName, createdAt: new Date().toISOString(), payload }, ...current]);
        refreshWorkflows().catch(() => undefined);
      });
    }
    return () => {
      socket.disconnect();
    };
  }, [activeWorkflow?.id, socketUrl]);

  if (!token) {
    return (
      <main className="grid min-h-screen place-items-center bg-paper p-6">
        <div className="w-full max-w-md rounded border border-stone-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded bg-ink text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold">OmniMind AI</h1>
              <p className="text-sm text-stone-500">Autonomous multimodal agent console</p>
            </div>
          </div>
          <div className="space-y-3">
            <input className="w-full rounded border border-stone-300 px-3 py-2" value={email} onChange={(event) => setEmail(event.target.value)} />
            <input className="w-full rounded border border-stone-300 px-3 py-2" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <button className="flex items-center justify-center gap-2 rounded bg-ink px-3 py-2 text-white" onClick={() => authenticate("login")}>
                <KeyRound className="h-4 w-4" /> Login
              </button>
              <button className="rounded border border-stone-300 px-3 py-2" onClick={() => authenticate("register")}>Register</button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen grid-cols-1 xl:grid-cols-[18rem_1fr_22rem]">
      <aside className="border-r border-stone-200 bg-white">
        <div className="flex h-14 items-center gap-3 border-b border-stone-200 px-4">
          <Bot className="h-5 w-5 text-coral" />
          <h1 className="font-bold">OmniMind AI</h1>
        </div>
        <div className="p-4">
          <label className="mb-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-ink px-3 py-2 text-white">
            <UploadCloud className="h-4 w-4" /> Upload Center
            <input className="hidden" type="file" onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)} />
          </label>
          {selectedFile ? <div className="mb-4 rounded border border-stone-200 p-2 text-xs text-stone-600">{selectedFile.name}</div> : null}
          <div className="space-y-2">
            {workflows.map((workflow) => (
              <button
                key={workflow.id}
                className="w-full rounded border border-stone-200 p-3 text-left text-sm hover:border-moss"
                onClick={() => setActiveWorkflow(workflow)}
              >
                <div className="font-medium">{workflow.title}</div>
                <div className="mt-1 text-xs text-stone-500">{workflow.status.toLowerCase()}</div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4">
          <div className="text-sm font-semibold">Agent Workspace</div>
          <button className="rounded border border-stone-300 px-3 py-1.5 text-sm" onClick={() => { window.localStorage.removeItem("omnimind.token"); setToken(null); }}>Logout</button>
        </div>
        <WorkflowBoard tasks={activeWorkflow?.tasks ?? []} />
        <div className="grid gap-4 p-4 lg:grid-cols-[1fr_20rem]">
          <section className="rounded border border-stone-200 bg-white">
            <div className="border-b border-stone-200 px-4 py-3 text-sm font-semibold">Chat</div>
            <div className="min-h-64 p-4">
              {activeWorkflow?.outputs?.[0]?.content ? (
                <article className="whitespace-pre-wrap text-sm leading-6">{activeWorkflow.outputs[0].content}</article>
              ) : (
                <div className="grid min-h-56 place-items-center text-center text-sm text-stone-500">
                  <div>
                    <Brain className="mx-auto mb-3 h-8 w-8 text-moss" />
                    Agent outputs appear here as workflows complete.
                  </div>
                </div>
              )}
            </div>
            <div className="border-t border-stone-200 p-3">
              <textarea className="h-28 w-full resize-none rounded border border-stone-300 p-3 text-sm" value={prompt} onChange={(event) => setPrompt(event.target.value)} />
              <div className="mt-3 flex justify-end">
                <button className="flex items-center gap-2 rounded bg-coral px-4 py-2 text-white disabled:opacity-60" onClick={submitWorkflow} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Run
                </button>
              </div>
            </div>
          </section>

          <section className="rounded border border-stone-200 bg-white p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <FileUp className="h-4 w-4 text-lake" /> Memory Viewer
            </div>
            <input className="w-full rounded border border-stone-300 px-3 py-2 text-sm" value={memoryQuery} onChange={(event) => setMemoryQuery(event.target.value)} placeholder="Search semantic memory" />
            <button className="mt-2 w-full rounded bg-moss px-3 py-2 text-sm text-white" onClick={searchMemory}>Search</button>
            <div className="mt-4 space-y-2">
              {memoryResults.map((result, index) => (
                <div key={index} className="rounded border border-stone-200 p-3 text-xs leading-5">
                  <div className="mb-1 font-semibold">score {result.score?.toFixed(2)}</div>
                  {result.content}
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>

      <ActivityLog events={[...events, ...(activeWorkflow?.events ?? [])]} />
    </main>
  );
}
