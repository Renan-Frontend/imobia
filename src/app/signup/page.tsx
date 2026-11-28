import { redirect } from "next/navigation";
import { isSafeInternalPath } from "@/lib/auth/access";

/** Signup fica no wizard do modal do dashboard. */
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  qs.set("reason", "account_required");
  if (isSafeInternalPath(params.next)) qs.set("next", params.next as string);
  redirect(`/dashboard?${qs.toString()}`);
}
