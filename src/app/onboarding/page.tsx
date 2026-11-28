import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getActiveMembership, getSessionUser } from "@/server/auth";

export default async function OnboardingPage() {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const membership = await getActiveMembership(user.id);
  if (membership?.organizations) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-8 font-display text-3xl tracking-tight">
        ImobIA
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Configure sua imobiliária</CardTitle>
          <CardDescription>
            Sua conta está pronta. Crie a organização para liberar o app
            completo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm />
        </CardContent>
      </Card>
    </main>
  );
}
