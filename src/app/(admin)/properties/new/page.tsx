import { redirect } from "next/navigation";

/** Criação abre em modal na lista de imóveis. */
export default function NewPropertyPage() {
  redirect("/properties?new=1");
}
