"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isSafeInternalPath } from "@/lib/auth/access";
import {
  REMEMBER_COOKIE,
  authSessionMaxAge,
} from "@/lib/auth/remember";
import { PLAN_IDS, type PlanId } from "@/lib/billing/plans";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const loginSchema = z.object({
  email: z.string().email("E-mail inválido."),
  password: z.string().min(6, "Senha com ao menos 6 caracteres."),
  next: z.string().optional(),
});

const wizardSignupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Informe seu nome completo.")
    .max(120, "Nome muito longo."),
  email: z.string().email("E-mail inválido."),
  password: z
    .string()
    .min(8, "Senha com ao menos 8 caracteres.")
    .regex(/[A-Z]/, "Inclua ao menos uma letra maiúscula.")
    .regex(/[a-z]/, "Inclua ao menos uma letra minúscula.")
    .regex(/\d/, "Inclua ao menos um número."),
  accountType: z.enum(["agency", "agent"], {
    message: "Selecione o tipo de conta.",
  }),
  organizationName: z
    .string()
    .trim()
    .min(2, "Informe o nome da imobiliária ou do corretor.")
    .max(120, "Nome muito longo."),
  cnpj: z
    .string()
    .trim()
    .max(20, "CNPJ inválido.")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .min(8, "Informe um telefone válido.")
    .max(30, "Telefone muito longo."),
  planId: z.enum(PLAN_IDS, { message: "Selecione um plano." }),
  next: z.string().optional(),
});

export type AuthState = {
  ok: boolean;
  message?: string;
};

function resolveNextPath(raw: string | undefined, fallback: string) {
  return isSafeInternalPath(raw) ? (raw as string) : fallback;
}

function slugifyOrgName(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "imobiliaria"}-${suffix}`;
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const remember = formData.get("remember") === "on";
  const jar = await cookies();
  jar.set(REMEMBER_COOKIE, remember ? "1" : "0", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: authSessionMaxAge(remember),
  });

  const supabase = await createClient({ remember });
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  redirect(resolveNextPath(parsed.data.next, "/dashboard"));
}

/** Finaliza o wizard de signup (passo 4) — ativa conta sem gateway. */
export async function completeSignupWizard(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const parsed = wizardSignupSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    accountType: formData.get("accountType"),
    organizationName: formData.get("organizationName"),
    cnpj: formData.get("cnpj") || "",
    phone: formData.get("phone"),
    planId: formData.get("planId"),
    next: formData.get("next") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const phone = parsed.data.phone.trim();
  const cnpj = parsed.data.cnpj?.trim() || null;
  const planId = parsed.data.planId as PlanId;

  const jar = await cookies();
  jar.set(REMEMBER_COOKIE, "1", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: authSessionMaxAge(true),
  });

  const supabase = await createClient({ remember: true });
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        phone,
        account_type: parsed.data.accountType,
        plan_id: planId,
      },
    },
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  if (!data.session || !data.user) {
    return {
      ok: true,
      message:
        "Conta criada. Confirme o e-mail (se exigido pelo projeto) e depois entre para acessar o painel.",
    };
  }

  const orgName = parsed.data.organizationName;
  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .insert({
      name: orgName,
      slug: slugifyOrgName(orgName),
      timezone: "America/Sao_Paulo",
      phone,
      cnpj,
      account_type: parsed.data.accountType,
      plan_id: planId,
      plan_status: "active",
    })
    .select("id")
    .single();

  if (orgError || !organization) {
    return {
      ok: false,
      message:
        orgError?.message ||
        "Conta criada, mas falhou ao criar a imobiliária. Tente em /onboarding.",
    };
  }

  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({
      organization_id: organization.id,
      user_id: data.user.id,
      role: "owner",
    });

  if (memberError) {
    return {
      ok: false,
      message:
        memberError.message ||
        "Conta criada, mas falhou ao vincular você como owner. Tente em /onboarding.",
    };
  }

  redirect(resolveNextPath(parsed.data.next, "/dashboard"));
}

/** @deprecated Prefer completeSignupWizard — mantido para /signup legado. */
export async function signUp(
  prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  return completeSignupWizard(prev, formData);
}

export async function createOrganization(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase não configurado." };
  }

  const name = String(formData.get("organizationName") || "").trim();
  if (name.length < 2) {
    return { ok: false, message: "Informe o nome da imobiliária." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .insert({
      name,
      slug: slugifyOrgName(name),
      timezone: "America/Sao_Paulo",
    })
    .select("id")
    .single();

  if (orgError || !organization) {
    return {
      ok: false,
      message: orgError?.message || "Falha ao criar a imobiliária.",
    };
  }

  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({
      organization_id: organization.id,
      user_id: user.id,
      role: "owner",
    });

  if (memberError) {
    return {
      ok: false,
      message: memberError.message || "Falha ao vincular membership.",
    };
  }

  redirect("/dashboard");
}

export async function signOut() {
  try {
    const jar = await cookies();
    jar.delete("imobia_demo_admin");
    jar.delete(REMEMBER_COOKIE);
  } catch {
    /* ignore */
  }

  if (!isSupabaseConfigured()) {
    redirect("/dashboard");
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/dashboard");
}
