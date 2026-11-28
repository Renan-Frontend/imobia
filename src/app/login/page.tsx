import { redirect } from "next/navigation";
import { isSafeInternalPath } from "@/lib/auth/access";

/** Login fica no shell do dashboard. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  if (isSafeInternalPath(params.next)) qs.set("next", params.next as string);
  if (params.reason) qs.set("reason", params.reason);
  const suffix = qs.toString();
  redirect(suffix ? `/dashboard?${suffix}` : "/dashboard");
}
