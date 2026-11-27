import { beforeEach, describe, expect, it } from "vitest";
import { executeImobiaTool } from "@/server/integrations/openai/tool-handlers";

type Row = Record<string, unknown>;

function createMockSupabase(seed: {
  properties: Row[];
  leads?: Row[];
}) {
  const state = {
    properties: [...seed.properties],
    leads: [...(seed.leads ?? [])],
    conversationsUpdates: [] as Row[],
    appointments: [] as Row[],
    usageEvents: [] as Row[],
  };

  const from = (table: string) => {
    const builder: Record<string, unknown> = {};
    let filters: Array<(row: Row) => boolean> = [];
    let limitN: number | null = null;
    let insertPayload: Row | null = null;
    let updatePayload: Row | null = null;
    let mode: "select" | "insert" | "update" = "select";
    let wantSingle = false;
    let wantMaybe = false;

    const api = {
      select(_cols?: string) {
        mode = "select";
        return api;
      },
      insert(payload: Row | Row[]) {
        mode = "insert";
        insertPayload = Array.isArray(payload) ? payload[0]! : payload;
        return api;
      },
      update(payload: Row) {
        mode = "update";
        updatePayload = payload;
        return api;
      },
      eq(column: string, value: unknown) {
        filters.push((row) => row[column] === value);
        return api;
      },
      ilike(column: string, pattern: string) {
        const needle = pattern.replace(/%/g, "").toLowerCase();
        filters.push((row) =>
          String(row[column] ?? "")
            .toLowerCase()
            .includes(needle),
        );
        return api;
      },
      gte(column: string, value: number) {
        filters.push((row) => Number(row[column]) >= value);
        return api;
      },
      lte(column: string, value: number) {
        filters.push((row) => Number(row[column]) <= value);
        return api;
      },
      or(_expr: string) {
        return api;
      },
      neq() {
        return api;
      },
      order() {
        return api;
      },
      limit(n: number) {
        limitN = n;
        return api;
      },
      single() {
        wantSingle = true;
        return api.thenable();
      },
      maybeSingle() {
        wantMaybe = true;
        return api.thenable();
      },
      thenable() {
        return Promise.resolve(api.execute());
      },
      then(resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) {
        return api.thenable().then(resolve, reject);
      },
      execute() {
        if (table === "properties") {
          if (mode === "select") {
            let rows = state.properties.filter((row) =>
              filters.every((fn) => fn(row)),
            );
            if (limitN != null) rows = rows.slice(0, limitN);
            if (wantMaybe || wantSingle) {
              return { data: rows[0] ?? null, error: null };
            }
            return { data: rows, error: null };
          }
        }

        if (table === "leads") {
          if (mode === "insert" && insertPayload) {
            const row = { id: "lead-new", ...insertPayload };
            state.leads.push(row);
            return { data: row, error: null };
          }
          if (mode === "update" && updatePayload) {
            const idx = state.leads.findIndex((row) =>
              filters.every((fn) => fn(row)),
            );
            if (idx < 0) return { data: null, error: null };
            state.leads[idx] = { ...state.leads[idx], ...updatePayload };
            return {
              data: wantMaybe || wantSingle ? state.leads[idx] : state.leads[idx],
              error: null,
            };
          }
          if (mode === "select") {
            const rows = state.leads.filter((row) =>
              filters.every((fn) => fn(row)),
            );
            return {
              data: wantMaybe || wantSingle ? rows[0] ?? null : rows,
              error: null,
            };
          }
        }

        if (table === "conversations" && mode === "update") {
          state.conversationsUpdates.push({ ...updatePayload, filters });
          return { data: null, error: null };
        }

        if (table === "appointments" && mode === "insert" && insertPayload) {
          const row = {
            id: "appt-1",
            scheduled_at: insertPayload.scheduled_at,
            ...insertPayload,
          };
          state.appointments.push(row);
          return { data: row, error: null };
        }

        if (table === "usage_events" && mode === "insert") {
          state.usageEvents.push(insertPayload ?? {});
          return { data: null, error: null };
        }

        return { data: null, error: null };
      },
    };

    // chain thenable for await without single()
    Object.assign(builder, api);
    return new Proxy(api, {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);
        return value;
      },
    });
  };

  return {
    state,
    client: { from } as unknown as Parameters<
      typeof executeImobiaTool
    >[2]["supabase"],
  };
}

const ORG_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1";
const ORG_B = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2";

describe("executeImobiaTool — isolamento e inventário real", () => {
  let mock: ReturnType<typeof createMockSupabase>;

  beforeEach(() => {
    mock = createMockSupabase({
      properties: [
        {
          id: "aa300000-0000-0000-0000-0000000000b1",
          organization_id: ORG_A,
          title: "Apto Pinheiros",
          property_type: "apartment",
          status: "available",
          neighborhood: "Pinheiros",
          city: "São Paulo",
          state: "SP",
          price_cents: 85000000,
          bedrooms: 2,
          bathrooms: 2,
          area_m2: 68,
          description: "Reformado",
        },
        {
          id: "bb300000-0000-0000-0000-0000000000b1",
          organization_id: ORG_B,
          title: "Apto Moema",
          property_type: "apartment",
          status: "available",
          neighborhood: "Moema",
          city: "São Paulo",
          state: "SP",
          price_cents: 62000000,
          bedrooms: 1,
          bathrooms: 1,
          area_m2: 42,
          description: "Studio",
        },
      ],
      leads: [
        {
          id: "aa500000-0000-0000-0000-0000000000d1",
          organization_id: ORG_A,
          contact_id: "contact-a",
        },
      ],
    });
  });

  it("search_properties só retorna imóveis da organização atual", async () => {
    const result = await executeImobiaTool(
      "search_properties",
      { city: "São Paulo", limit: 10 },
      {
        organizationId: ORG_A,
        contactId: "contact-a",
        conversationId: "conv-a",
        leadId: null,
        supabase: mock.client,
      },
    );

    const payload = result.result as {
      count: number;
      properties: Array<{ id: string; title: string }>;
    };
    expect(payload.count).toBe(1);
    expect(payload.properties[0]?.title).toBe("Apto Pinheiros");
    expect(
      payload.properties.every((p) => p.id.startsWith("aa3")),
    ).toBe(true);
  });

  it("get_property_details não revela imóvel de outro tenant", async () => {
    const result = await executeImobiaTool(
      "get_property_details",
      { property_id: "bb300000-0000-0000-0000-0000000000b1" },
      {
        organizationId: ORG_A,
        contactId: "contact-a",
        conversationId: "conv-a",
        leadId: null,
        supabase: mock.client,
      },
    );

    expect(result.result).toMatchObject({ error: "not_found" });
  });

  it("create_lead rejeita property_id de outra org", async () => {
    const result = await executeImobiaTool(
      "create_lead",
      {
        intent: "buy",
        property_id: "bb300000-0000-0000-0000-0000000000b1",
      },
      {
        organizationId: ORG_A,
        contactId: "contact-a",
        conversationId: "conv-a",
        leadId: null,
        supabase: mock.client,
      },
    );

    expect(result.result).toMatchObject({ error: "property_not_in_org" });
  });

  it("transfer_to_agent marca handoff", async () => {
    const result = await executeImobiaTool(
      "transfer_to_agent",
      { reason: "Cliente pediu corretor" },
      {
        organizationId: ORG_A,
        contactId: "contact-a",
        conversationId: "conv-a",
        leadId: "aa500000-0000-0000-0000-0000000000d1",
        supabase: mock.client,
      },
    );

    expect(result.transferred).toBe(true);
    expect(mock.state.usageEvents.length).toBe(1);
  });

  it("argumentos inválidos são rejeitados", async () => {
    const result = await executeImobiaTool(
      "get_property_details",
      { property_id: "nao-uuid" },
      {
        organizationId: ORG_A,
        contactId: "contact-a",
        conversationId: "conv-a",
        leadId: null,
        supabase: mock.client,
      },
    );
    expect(result.result).toMatchObject({ error: "argumentos_invalidos" });
  });
});

describe("dedupe wamid (unidade)", () => {
  it("provider_message_id é a chave de deduplicação", () => {
    const seen = new Set<string>();
    const wamid = "wamid.HBgLMT...";
    expect(seen.has(wamid)).toBe(false);
    seen.add(wamid);
    expect(seen.has(wamid)).toBe(true);
  });
});
