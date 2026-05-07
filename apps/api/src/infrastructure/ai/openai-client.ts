import OpenAI from "openai";
import { env } from "../../config/env.js";

export const openai = env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: env.OPENAI_API_KEY })
  : undefined;

export async function generateText(system: string, prompt: string): Promise<string> {
  if (!openai) {
    return `AI provider is not configured. Draft response for: ${prompt}`;
  }

  const response = await openai.chat.completions.create({
    model: env.OPENAI_TEXT_MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt }
    ],
    temperature: 0.4
  });

  return response.choices[0]?.message.content ?? "";
}

export async function embedText(input: string): Promise<number[]> {
  if (!openai) return Array.from({ length: 256 }, (_, index) => Math.sin(input.length + index));

  const response = await openai.embeddings.create({
    model: env.OPENAI_EMBEDDING_MODEL,
    input
  });

  return response.data[0]?.embedding ?? [];
}
