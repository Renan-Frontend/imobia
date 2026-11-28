import { redirect } from "next/navigation";

/** Detalhe abre em modal na lista de imóveis. */
export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/properties?id=${encodeURIComponent(id)}`);
}
