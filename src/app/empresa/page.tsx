import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "50.967.245 THYALLITA RIBEIRO DE SOUZA",
  description: "Dados oficiais da empresa para verificação comercial.",
  robots: { index: true, follow: true },
};

/**
 * Página pública (sem login) com dados da MEI — uso em verificação Meta.
 */
export default function EmpresaPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        margin: 0,
        padding: "48px 20px",
        fontFamily:
          'Georgia, "Times New Roman", Times, serif',
        background: "#f7f4ef",
        color: "#1a1a1a",
      }}
    >
      <article
        style={{
          maxWidth: 640,
          margin: "0 auto",
          lineHeight: 1.55,
        }}
      >
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 13,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#5c5346",
          }}
        >
          Empresa
        </p>
        <h1
          style={{
            margin: "0 0 24px",
            fontSize: "1.75rem",
            fontWeight: 600,
          }}
        >
          50.967.245 THYALLITA RIBEIRO DE SOUZA
        </h1>

        <dl style={{ margin: 0 }}>
          <Row label="CNPJ" value="50.967.245/0001-60" />
          <Row
            label="Endereço"
            value="Rua C117, nº 95, Casa 3, Setor Jardim América, Goiânia – GO, CEP 74225-380, Brasil"
          />
          <Row label="Telefone" value="+55 62 98331-1083" />
          <Row
            label="Atividade"
            value="Serviços profissionais e atendimento comercial via WhatsApp Business."
          />
        </dl>

        <p
          style={{
            marginTop: 40,
            fontSize: 13,
            color: "#5c5346",
          }}
        >
          Página institucional pública para identificação da empresa.
        </p>
      </article>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <dt
        style={{
          margin: 0,
          fontSize: 12,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: "#5c5346",
        }}
      >
        {label}
      </dt>
      <dd style={{ margin: "4px 0 0", fontSize: 17 }}>{value}</dd>
    </div>
  );
}
