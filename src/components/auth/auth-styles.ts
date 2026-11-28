export const AUTH_FIELD_CLASS =
  "h-11 w-full rounded-xl border border-transparent bg-[#F3F5F4] pl-10 pr-10 text-sm text-[#0B2E22] placeholder:text-[#8A9A93] outline-none transition focus:border-[#50E3A4]/50 focus:bg-white focus:ring-2 focus:ring-[#50E3A4]/25 sm:h-12 sm:pl-11 sm:pr-11 sm:text-[0.9375rem]";

export const AUTH_BTN_CLASS =
  "mt-1.5 h-11 w-full gap-2 rounded-xl !bg-[#0F5C45] text-sm font-semibold !text-white shadow-none hover:!bg-[#0c4d3a] sm:mt-2 sm:h-12 sm:text-[0.95rem]";

export type AuthPanelMode =
  | "login"
  | "signup"
  | "signup-1"
  | "signup-2"
  | "signup-3"
  | "signup-4"
  | "forgot"
  | "reset";

export type SignupStep = 1 | 2 | 3 | 4;

export function signupPanelMode(step: SignupStep): AuthPanelMode {
  return `signup-${step}` as AuthPanelMode;
}
