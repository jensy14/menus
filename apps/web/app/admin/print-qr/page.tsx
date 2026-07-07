import { redirect } from "next/navigation";
import { getAdminSession } from "../../../lib/admin-session";
import { PrintQrClient } from "./print-qr-client";

type SearchParams = Promise<{ code?: string; label?: string; venue?: string }>;

export default async function PrintQrPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }

  const params = await searchParams;
  const code = params.code ?? "";
  const label = params.label ?? "Mesa";
  const venue = params.venue ?? "Menus";

  if (!code) {
    redirect("/admin");
  }

  return <PrintQrClient code={code} label={label} venue={venue} />;
}
