import Link from "next/link";
import { ComponentPreview } from "@/components/design-system/component-preview";
import { isDemoMode } from "@/lib/auth/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";

export default async function ComponentsPage() {
  await connection();
  if (!isDemoMode()) notFound();
  return <><div className="mx-auto w-full max-w-desktop px-screen pt-4"><Link href="/" className="inline-flex min-h-control items-center text-brand underline underline-offset-4">Abrir la aplicación →</Link></div><ComponentPreview /></>;
}
