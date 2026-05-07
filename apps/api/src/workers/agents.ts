import type { AgentType } from "@omnimind/shared";
import { generateText } from "../infrastructure/ai/openai-client.js";

const systemPrompts: Record<AgentType, string> = {
  orchestrator: "Plan and coordinate AI workflows.",
  vision: "Analyze images, OCR, captions, UI screenshots, and visual context.",
  speech: "Transcribe audio, identify speakers when possible, and summarize speech.",
  video: "Analyze video scenes, transcripts, frame summaries, and highlights.",
  content: "Generate high-quality blogs, social posts, LinkedIn content, and scripts.",
  research: "Analyze research questions and produce structured findings.",
  seo: "Optimize content for search intent, metadata, keywords, and readability.",
  memory: "Extract durable facts and useful memory from the input."
};

export async function runAgent(agentType: AgentType, input: unknown) {
  const prompt = JSON.stringify(input, null, 2);
  const summary = await generateText(systemPrompts[agentType], prompt);
  return {
    summary,
    data: {
      agentType,
      summary,
      generatedAt: new Date().toISOString()
    },
    memory: agentType === "memory" ? [summary] : []
  };
}
