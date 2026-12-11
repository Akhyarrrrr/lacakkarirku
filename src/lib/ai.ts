import Groq from "groq-sdk";

/** Groq retired llama-3.3-70b-versatile on 2026-08-16; this is its recommended replacement. */
export const GROQ_MODEL = "openai/gpt-oss-120b";

let groqClient: Groq | null = null;

export function getGroqClient() {
  if (groqClient) return groqClient;

  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not defined");
  }

  groqClient = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  return groqClient;
}
