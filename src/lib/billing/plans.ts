export type PlanId = "starter" | "professional" | "enterprise";

export type PlanDefinition = {
  id: PlanId;
  name: string;
  priceLabel: string;
  priceCents: number;
  popular?: boolean;
  features: string[];
};

export const PLANS: PlanDefinition[] = [
  {
    id: "starter",
    name: "Starter",
    priceLabel: "R$ 49,90",
    priceCents: 4990,
    features: [
      "Até 20 imóveis",
      "Inbox WhatsApp básico",
      "1 usuário",
      "Suporte por e-mail",
    ],
  },
  {
    id: "professional",
    name: "Profissional",
    priceLabel: "R$ 99,90",
    priceCents: 9990,
    popular: true,
    features: [
      "Até 100 imóveis",
      "Atendimento com IA",
      "Até 5 usuários",
      "Relatórios e métricas",
      "Suporte prioritário",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    priceLabel: "R$ 199,90",
    priceCents: 19990,
    features: [
      "Imóveis ilimitados",
      "IA avançada + handoff",
      "Usuários ilimitados",
      "API e integrações",
      "Gerente de sucesso",
    ],
  },
];

export function getPlan(id: PlanId) {
  return PLANS.find((p) => p.id === id) ?? PLANS[1]!;
}

export const PLAN_IDS = PLANS.map((p) => p.id) as [PlanId, ...PlanId[]];
