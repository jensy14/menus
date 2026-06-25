import { redirect } from "next/navigation";
import { botanaBrand } from "@menus/shared";

export default function HomePage() {
  redirect(`/menu/${botanaBrand.qrCode}`);
}
