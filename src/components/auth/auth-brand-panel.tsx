import Image from "next/image";
import type { AuthPanelMode } from "@/components/auth/auth-styles";

const PANEL_ART: Record<AuthPanelMode, string> = {
  login: "/auth/imobia-painel-login.png",
  signup: "/auth/imobia-painel-signup-1.png",
  "signup-1": "/auth/imobia-painel-signup-1.png",
  "signup-2": "/auth/imobia-painel-signup-2.png",
  "signup-3": "/auth/imobia-painel-signup-3.png",
  "signup-4": "/auth/imobia-painel-signup-4.png",
  forgot: "/auth/imobia-painel-forgot.png",
  reset: "/auth/imobia-painel-reset.png",
};

const PANEL_LABEL: Record<AuthPanelMode, string> = {
  login: "Bem-vindo de volta ao ImobIA",
  signup: "Crie sua conta no ImobIA",
  "signup-1": "Crie sua conta no ImobIA",
  "signup-2": "Complete seus dados",
  "signup-3": "Escolha o plano ideal",
  "signup-4": "Finalize sua assinatura",
  forgot: "Recupere o acesso ao ImobIA",
  reset: "Crie uma nova senha",
};

/**
 * Painel esquerdo só em lg+.
 * object-contain = arte inteira (sem corte).
 * Fundo #00251d = verde da arte (sem faixa preta nas laterais).
 */
export function AuthBrandPanel({ mode }: { mode: AuthPanelMode }) {
  return (
    <aside
      className="relative hidden min-h-0 w-[min(280px,32vw)] shrink-0 self-stretch overflow-hidden bg-[#00251d] lg:block xl:w-[300px]"
      aria-label={PANEL_LABEL[mode]}
    >
      <Image
        src={PANEL_ART[mode]}
        alt=""
        fill
        priority
        unoptimized
        sizes="(min-width: 1280px) 300px, 280px"
        className="object-contain object-center"
        draggable={false}
      />
    </aside>
  );
}
