import { redirect } from "next/navigation";

export default function KitchenRedirectPage() {
  redirect("/admin/operations");
}
