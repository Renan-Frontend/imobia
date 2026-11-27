import { describe, expect, it, vi } from "vitest";
import {
  describeOpenAIFailure,
  isOpenAIFailure,
  OPENAI_FALLBACK_REPLY,
} from "@/server/integrations/openai/errors";

describe("OpenAI failure handling", () => {
  it("detecta falhas tipicas da API", () => {
    expect(
      isOpenAIFailure({ name: "APIError", status: 429, message: "rate limit" }),
    ).toBe(true);
    expect(isOpenAIFailure({ message: "timeout talking to openai" })).toBe(
      true,
    );
    expect(isOpenAIFailure(new Error("db down"))).toBe(false);
  });

  it("expõe fallback estável para o usuário", () => {
    expect(OPENAI_FALLBACK_REPLY.length).toBeGreaterThan(20);
    expect(OPENAI_FALLBACK_REPLY).toMatch(/corretor|instantes|automático/i);
  });

  it("describeOpenAIFailure retorna mensagem segura", () => {
    expect(describeOpenAIFailure(new Error("boom"))).toBe("boom");
    expect(describeOpenAIFailure("x")).toBe("openai_unknown_error");
  });
});

describe("runImobiaAgent fallback (mock OpenAI)", () => {
  it("retorna fallback quando responses.create falha", async () => {
    vi.resetModules();
    vi.doMock("@/server/integrations/openai/client", () => ({
      createOpenAIClient: () => ({
        responses: {
          create: async () => {
            const err = new Error("OpenAI overloaded");
            (err as { status?: number }).status = 503;
            throw err;
          },
        },
      }),
    }));

    const { runImobiaAgent } = await import(
      "@/server/integrations/openai/agent"
    );

    const inserts: unknown[] = [];
    const result = await runImobiaAgent({
      organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1",
      organizationName: "Horizon",
      contactId: "c1",
      conversationId: "v1",
      leadId: null,
      systemPrompt: "teste",
      model: "gpt-4o-mini",
      temperature: 0.2,
      history: [],
      userMessage: "Oi",
      supabase: {
        from: () => ({
          insert: async (payload: unknown) => {
            inserts.push(payload);
            return { error: null };
          },
        }),
      } as never,
    });

    expect(result.failed).toBe(true);
    expect(result.replyText).toBe(OPENAI_FALLBACK_REPLY);
    // Não contabiliza ai_completion em falha
    expect(inserts).toHaveLength(0);

    vi.doUnmock("@/server/integrations/openai/client");
    vi.resetModules();
  });
});
