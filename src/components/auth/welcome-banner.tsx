type WelcomeBannerProps = {
  organizationName: string;
  userEmail?: string | null;
  isDemo?: boolean;
};

/** Versão compacta para cliente autenticado — sem propaganda de cadastro. */
export function WelcomeBanner({
  organizationName,
  userEmail,
  isDemo = false,
}: WelcomeBannerProps) {
  const firstName =
    userEmail?.split("@")[0]?.replace(/[._]/g, " ")?.trim() || "bem-vindo";

  return (
    <section
      className="imobia-banner-enter relative isolate w-full overflow-hidden border-b border-emerald-900/20 bg-[#042016] text-white"
      aria-label="Boas-vindas"
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-80"
        style={{
          background:
            "linear-gradient(100deg, #03160f 0%, #053225 55%, #064e3b 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 top-[-60%] h-[180%] w-64 rounded-full bg-emerald-400/15 blur-3xl"
      />

      <div className="relative flex min-h-[56px] items-center justify-between gap-4 px-4 py-3 md:min-h-[64px] md:px-8">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white md:text-[15px]">
            Olá, <span className="capitalize text-emerald-200">{firstName}</span>
            {" — "}
            <span className="text-white/90">{organizationName}</span>
          </p>
          <p className="truncate text-xs text-emerald-100/70">
            {isDemo
              ? "Conta de teste ativa. Seu espaço está pronto para criar."
              : "Bem-vindo de volta. Seu painel está pronto para operar."}
          </p>
        </div>
      </div>
    </section>
  );
}
