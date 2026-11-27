import "server-only";

import OpenAI from "openai";

export function getOpenAIApiKey() {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error("OPENAI_API_KEY não configurado no servidor.");
  }
  return key;
}

export function createOpenAIClient() {
  return new OpenAI({ apiKey: getOpenAIApiKey() });
}
