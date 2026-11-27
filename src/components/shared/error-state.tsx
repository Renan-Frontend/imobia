import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function ErrorState({
  title = "Não foi possível carregar",
  message,
  retryHref,
}: {
  title?: string;
  message: string;
  retryHref?: string;
}) {
  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
        <div className="space-y-2">
          <h2 className="font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground">{message}</p>
          {retryHref ? (
            <Button asChild variant="outline" size="sm">
              <Link href={retryHref}>Tentar novamente</Link>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
