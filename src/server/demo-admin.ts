"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_ADMIN_COOKIE } from "@/lib/auth/demo-admin";
import { isSafeInternalPath } from "@/lib/auth/access";

/** Modo admin de teste desativado — sempre false. */
export async function hasDemoAdminSession() {
  return false;
}

/** Legado: não cria mais sessão demo; só limpa cookie antigo. */
export async function enterDemoAdmin(formData?: FormData) {
  const jar = await cookies();
  jar.delete(DEMO_ADMIN_COOKIE);

  const next = formData?.get("next");
  const nextPath =
    typeof next === "string" && isSafeInternalPath(next) ? next : "/dashboard";
  redirect(nextPath);
}

export async function exitDemoAdmin() {
  const jar = await cookies();
  jar.delete(DEMO_ADMIN_COOKIE);
  redirect("/dashboard");
}
