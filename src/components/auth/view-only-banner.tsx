"use client";

import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import { GuestLoginButton } from "@/components/auth/guest-login-button";

/**
 * Desktop/tablet (md+): arte 4K + card no slot.
 * Mobile: arte exclusiva full-bleed + textos/CTAs HTML à esquerda.
 */
const ART_4K = "/banners/imobia-visitor-modelo-4k.png";
const ART_MOBILE = "/banners/imobia-visitor-mobile.jpg";

export function ViewOnlyBanner() {
  return (
    <section
      className="relative isolate -mt-px w-full overflow-hidden bg-[#002216] md:border-b md:border-emerald-950/30"
      aria-label="Apresentação ImobIA"
    >
      <div className="imobia-banner-enter relative w-full">
        {/* md+: arte completa + card no slot à direita */}
        <div className="relative hidden w-full overflow-hidden md:block">
          <Image
            src={ART_4K}
            alt=""
            width={3840}
            height={740}
            sizes="(max-width: 1280px) 100vw, min(3840px, calc(100vw - 240px))"
            className="pointer-events-none block h-auto w-full select-none"
            priority
            draggable={false}
          />

          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-[9%] right-[1.8%] z-[9] w-[min(28%,240px)] rounded-[0.9rem] bg-[#031a12] lg:inset-y-[10%] lg:right-[2%] lg:w-[min(26%,280px)] xl:right-[2.2%] xl:w-[min(24.5%,300px)] 2xl:right-[2.4%] 2xl:w-[min(23.5%,320px)]"
          />
          <div className="absolute inset-y-[9%] right-[1.8%] z-10 w-[min(28%,240px)] lg:inset-y-[10%] lg:right-[2%] lg:w-[min(26%,280px)] xl:right-[2.2%] xl:w-[min(24.5%,300px)] 2xl:right-[2.4%] 2xl:w-[min(23.5%,320px)]">
            <ConversionCard />
          </div>
        </div>

        {/* Mobile: arte exclusiva como fundo full-bleed — sem miniatura, sem redesenhar a casa */}
        <div className="relative min-h-[220px] w-full overflow-hidden md:hidden">
          <Image
            src={ART_MOBILE}
            alt=""
            fill
            priority
            sizes="100vw"
            className="pointer-events-none object-cover object-[72%_center] select-none"
            draggable={false}
          />

          {/* Leve vinheta à esquerda só para legibilidade do texto */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-[62%] bg-gradient-to-r from-[#002216]/55 via-[#002216]/25 to-transparent"
          />

          <div className="relative z-10 flex min-h-[220px] flex-col justify-center px-4 py-4 pr-[38%] max-[360px]:pr-[34%]">
            <h2 className="max-w-[16ch] text-[clamp(1.15rem,5vw,1.4rem)] font-bold leading-[1.15] tracking-tight text-white">
              Gerencie e venda imóveis com o{" "}
              <span className="text-[#50E3A4]">ImobIA</span>
            </h2>
            <p className="mt-2 max-w-[28ch] text-[13px] leading-snug text-white/85">
              Mais leads, mais controle e mais vendas — em um só lugar.
            </p>

            <div className="mt-3.5 flex w-full max-w-[300px] flex-col gap-2.5 min-[380px]:max-w-none min-[380px]:flex-row min-[380px]:items-stretch min-[380px]:gap-3">
              <GuestLoginButton
                label="Criar conta"
                title="Criar conta"
                description="Crie sua conta ImobIA e comece a usar o painel na sua imobiliária."
                size="lg"
                endIcon={
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                }
                className="h-12 w-full flex-1 gap-1.5 rounded-full border-0 bg-[#50E3A4] px-4 text-[14px] font-bold text-[#002216] shadow-none hover:bg-[#6eebc0]"
              />
              <GuestLoginButton
                label="Fazer login"
                title="Entrar"
                description="Entre na sua conta ImobIA para continuar de onde parou."
                initialMode="login"
                size="lg"
                variant="outline"
                endIcon={
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                }
                className="h-12 w-full flex-1 gap-1.5 rounded-full !border !border-[#50E3A4] !bg-[#002216] px-4 text-[14px] font-bold !text-white shadow-none hover:!bg-[#002216] hover:!text-white"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ConversionCard() {
  return (
    <div className="relative z-10 flex h-full w-full flex-col justify-between gap-1.5 rounded-[0.9rem] bg-[#042016] px-2.5 py-2 shadow-[inset_0_0_0_1.5px_rgba(80,227,164,0.75)] lg:gap-2 lg:rounded-[1rem] lg:px-3.5 lg:py-3 2xl:gap-2.5 2xl:px-4 2xl:py-3.5">
      <div className="flex items-center gap-1.5 text-[0.8rem] font-bold tracking-tight text-[#50E3A4] lg:gap-2 lg:text-[0.95rem] 2xl:text-[1.05rem]">
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#50E3A4]/20 lg:h-6 lg:w-6 2xl:h-7 2xl:w-7">
          <Sparkles
            className="h-3 w-3 text-[#50E3A4] lg:h-3.5 lg:w-3.5 2xl:h-4 2xl:w-4"
            aria-hidden
          />
        </span>
        Automatize sua empresa
      </div>

      <p className="text-[0.7rem] leading-snug text-white lg:text-[0.875rem] 2xl:text-[0.95rem]">
        Cadastre imóveis, organize leads e acompanhe conversas e métricas — com
        o ImobIA junto com você.
      </p>

      <GuestLoginButton
        label="Criar conta"
        title="Criar conta"
        description="Crie sua conta ImobIA e comece a usar o painel na sua imobiliária."
        size="lg"
        endIcon={
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4"
            aria-hidden
          />
        }
        className="w-full gap-2 !h-8 !rounded-full !border-0 !bg-[#50E3A4] !text-[0.75rem] !font-bold !text-[#002216] !shadow-none transition-colors duration-200 hover:!bg-[#6eebc0] lg:!h-10 lg:!text-[0.875rem] 2xl:!h-11 2xl:!text-[0.95rem]"
      />

      <div className="border-t border-[#50E3A4]/25 pt-1.5 lg:pt-2">
        <div className="flex items-center justify-center gap-1 text-[0.75rem] text-white/85 lg:gap-1.5 lg:text-[0.9375rem] 2xl:text-base">
          <span>Já sou cliente?</span>
          <GuestLoginButton
            label="Entrar"
            title="Entrar"
            description="Entre na sua conta ImobIA para continuar de onde parou."
            initialMode="login"
            variant="link"
            size="sm"
            className="h-auto px-0.5 text-[0.75rem] font-bold text-[#50E3A4] underline-offset-4 hover:bg-transparent hover:text-[#6eebc0] hover:underline lg:text-[0.9375rem] 2xl:text-base"
          />
        </div>
      </div>
    </div>
  );
}
