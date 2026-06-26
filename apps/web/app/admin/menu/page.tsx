import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { AdminMenuPanel } from "../../../components/admin-menu-panel";
import { AdminShell } from "../../../components/admin-shell";
import { getAdminMenu } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminMenuPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, venueId, cookieHeader } = context;
  const menu = await getAdminMenu(venueId, { cookie: cookieHeader }).catch(() => []);

  return (
    <AdminShell
      session={session}
      restaurantName={getVenueBrand(venueId).name}
      brandVenueId={venueId}
      activeSection="menu"
      eyebrow="Operación / Menú"
      title="Menú y catálogo"
      subtitle="Categorías, platos, media y estados de publicación en una vista dedicada."
    >
      <AdminMenuPanel venueId={venueId} menu={menu ?? []} currentUserName={session.name} />
    </AdminShell>
  );
}
