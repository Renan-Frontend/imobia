import type { PlanId } from "@/lib/billing/plans";

export type AccountType = "agency" | "agent";

export type SignupWizardData = {
  fullName: string;
  email: string;
  password: string;
  accountType: AccountType;
  organizationName: string;
  cnpj: string;
  phone: string;
  planId: PlanId;
};

export const INITIAL_SIGNUP_DATA: SignupWizardData = {
  fullName: "",
  email: "",
  password: "",
  accountType: "agency",
  organizationName: "",
  cnpj: "",
  phone: "",
  planId: "professional",
};
