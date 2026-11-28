import { redirect } from "next/navigation";

/** A home do produto é o shell do dashboard. */
export default function HomePage() {
  redirect("/dashboard");
}
