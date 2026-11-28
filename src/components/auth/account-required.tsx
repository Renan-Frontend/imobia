import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AccountRequired({
  title = "Conta necessária",
  description = "Esta área faz parte do app completo e só fica disponível após criar e entrar com uma conta.",
  nextPath,
}: {
  title?: string;
  description?: string;
  nextPath?: string;
}) {
  const signupHref = nextPath
    ? `/signup?next=${encodeURIComponent(nextPath)}`
    : "/signup";
  const loginHref = nextPath
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : "/login";

  return (
    <Card className="mx-auto max-w-lg border-dashed">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Lock className="h-5 w-5 text-muted-foreground" />
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button asChild>
          <Link href={signupHref}>Criar conta</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={loginHref}>Já tenho conta</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/dashboard">Voltar à demo</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
