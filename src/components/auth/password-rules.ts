export type PasswordRuleKey = "length" | "upper" | "lower" | "number";

export const PASSWORD_RULES: {
  key: PasswordRuleKey;
  label: string;
  test: (v: string) => boolean;
}[] = [
  {
    key: "length",
    label: "Mínimo de 8 caracteres",
    test: (v) => v.length >= 8,
  },
  {
    key: "upper",
    label: "Uma letra maiúscula (A–Z)",
    test: (v) => /[A-Z]/.test(v),
  },
  {
    key: "lower",
    label: "Uma letra minúscula (a–z)",
    test: (v) => /[a-z]/.test(v),
  },
  {
    key: "number",
    label: "Um número (0–9)",
    test: (v) => /\d/.test(v),
  },
];

export function passwordMeetsAllRules(password: string) {
  return PASSWORD_RULES.every((r) => r.test(password));
}
